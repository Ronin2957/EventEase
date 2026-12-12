const express = require('express');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Category = require('../models/Category');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { protect, optionalProtect, authorize } = require('../middleware/auth');

const router = express.Router();

const notifyUsers = async (userIds, payload) => {
  if (!userIds || userIds.length === 0) return;
  const docs = userIds.map((uid) => ({
    user: uid,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'info',
    relatedEvent: payload.relatedEvent || null,
  }));
  await Notification.insertMany(docs);
};

// GET /api/events
router.get('/', optionalProtect, async (req, res, next) => {
  try {
    const {
      search,
      category,
      eventStatus,
      approvalStatus,
      scope = 'public',
      sort = 'date_asc',
    } = req.query;

    const filter = {};

    if (scope === 'mine') {
      if (!req.user) {
        return res.status(401).json({ message: 'Authentication required to view your events.' });
      }
      filter.organizer = req.user._id;
      if (approvalStatus && approvalStatus !== 'all') {
        filter.approvalStatus = approvalStatus;
      }
    } else if (scope === 'all') {
      if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin access required to view all events.' });
      }
      if (approvalStatus && approvalStatus !== 'all') {
        filter.approvalStatus = approvalStatus;
      }
    } else {
      // Public & Student view: only approved events are visible
      filter.approvalStatus = 'approved';
    }

    if (eventStatus && eventStatus !== 'all') {
      filter.eventStatus = eventStatus;
    }

    if (category && category !== 'all') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = category;
      } else {
        const catDoc = await Category.findOne({
          $or: [
            { slug: category.toLowerCase() },
            { name: new RegExp(`^${category}$`, 'i') },
          ],
        });
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          return res.json({ events: [] });
        }
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { venue: regex }, { tags: regex }];
    }

    const sortOptions = {
      date_asc: { date: 1, createdAt: -1 },
      date_desc: { date: -1, createdAt: -1 },
      popular: { registeredCount: -1, date: 1 },
      newest: { createdAt: -1 },
    };

    const events = await Event.find(filter)
      .populate('category', 'name slug color icon')
      .populate('organizer', 'name email department')
      .sort(sortOptions[sort] || sortOptions.date_asc)
      .lean();

    let registeredMap = {};
    if (req.user) {
      const myRegs = await Registration.find({
        student: req.user._id,
        status: 'registered',
      }).lean();
      myRegs.forEach((r) => {
        registeredMap[String(r.event)] = {
          registrationId: r._id,
          ticketCode: r.ticketCode,
          status: r.status,
        };
      });
    }

    const enriched = events.map((ev) => ({
      ...ev,
      myRegistration: registeredMap[String(ev._id)] || null,
    }));

    res.json({ events: enriched });
  } catch (error) {
    next(error);
  }
});

// GET /api/events/:id
router.get('/:id', optionalProtect, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const event = await Event.findById(req.params.id)
      .populate('category', 'name slug color icon description')
      .populate('organizer', 'name email department collegeId')
      .lean();

    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const isOwnerOrAdmin =
      req.user &&
      (req.user.role === 'admin' || String(event.organizer._id) === String(req.user._id));

    if (event.approvalStatus !== 'approved' && !isOwnerOrAdmin) {
      return res.status(403).json({ message: 'This event is awaiting admin approval.' });
    }

    let myRegistration = null;
    if (req.user) {
      const reg = await Registration.findOne({
        event: event._id,
        student: req.user._id,
      }).lean();
      if (reg) {
        myRegistration = {
          registrationId: reg._id,
          status: reg.status,
          ticketCode: reg.ticketCode,
          registeredAt: reg.registeredAt,
        };
      }
    }

    res.json({ event: { ...event, myRegistration } });
  } catch (error) {
    next(error);
  }
});

// POST /api/events (Organizer or Admin)
router.post('/', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const { title, description, category, date, time, venue, capacity, bannerUrl, tags } = req.body;

    if (!title || !description || !category || !date || !time || !venue || !capacity) {
      return res.status(400).json({ message: 'All required event fields must be provided.' });
    }

    const catExists = await Category.findById(category);
    if (!catExists) {
      return res.status(400).json({ message: 'Selected category does not exist.' });
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
        ? tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

    const isAdmin = req.user.role === 'admin';

    const event = await Event.create({
      title,
      description,
      category,
      organizer: req.user._id,
      date,
      time,
      venue,
      capacity: Number(capacity),
      bannerUrl: bannerUrl || '',
      tags: parsedTags,
      approvalStatus: isAdmin ? 'approved' : 'pending',
      eventStatus: 'upcoming',
    });

    if (!isAdmin) {
      const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
      await notifyUsers(
        admins.map((a) => a._id),
        {
          title: 'New Event Awaiting Approval',
          message: `"${event.title}" submitted by ${req.user.name} is ready for review.`,
          type: 'info',
          relatedEvent: event._id,
        }
      );
    }

    const populated = await Event.findById(event._id)
      .populate('category', 'name slug color icon')
      .populate('organizer', 'name email department');

    res.status(201).json({
      message: isAdmin
        ? 'Event created and published.'
        : 'Event created and submitted for admin approval.',
      event: populated,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/events/:id (Organizer owner or Admin)
router.put('/:id', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit events you created.' });
    }

    const { title, description, category, date, time, venue, capacity, bannerUrl, tags } = req.body;

    if (capacity !== undefined && Number(capacity) < event.registeredCount) {
      return res.status(400).json({
        message: `Capacity cannot be less than current registered count (${event.registeredCount}).`,
      });
    }

    if (title !== undefined) event.title = title;
    if (description !== undefined) event.description = description;
    if (category !== undefined) event.category = category;
    if (date !== undefined) event.date = date;
    if (time !== undefined) event.time = time;
    if (venue !== undefined) event.venue = venue;
    if (capacity !== undefined) event.capacity = Number(capacity);
    if (bannerUrl !== undefined) event.bannerUrl = bannerUrl;
    if (tags !== undefined) {
      event.tags = Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean)
        : String(tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    // If an organizer edits a previously rejected event, resubmit for approval
    if (req.user.role === 'organizer' && event.approvalStatus === 'rejected') {
      event.approvalStatus = 'pending';
      event.rejectionReason = '';
      if (event.eventStatus === 'cancelled') {
        event.eventStatus = 'upcoming';
      }
    }

    await event.save();

    if (event.approvalStatus === 'approved') {
      const regs = await Registration.find({ event: event._id, status: 'registered' }).select(
        'student'
      );
      await notifyUsers(
        regs.map((r) => r.student),
        {
          title: 'Event Details Updated',
          message: `Details for "${event.title}" have been updated. Check the latest schedule and venue.`,
          type: 'info',
          relatedEvent: event._id,
        }
      );
    }

    const populated = await Event.findById(event._id)
      .populate('category', 'name slug color icon')
      .populate('organizer', 'name email department');

    res.json({ message: 'Event updated successfully.', event: populated });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/events/:id/status (Organizer owner or Admin)
router.patch('/:id/status', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const { eventStatus } = req.body;
    const validStatuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
    if (!validStatuses.includes(eventStatus)) {
      return res.status(400).json({ message: 'Invalid event status.' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update status for your own events.' });
    }

    event.eventStatus = eventStatus;
    await event.save();

    const regs = await Registration.find({ event: event._id, status: 'registered' }).select(
      'student'
    );
    if (regs.length > 0) {
      await notifyUsers(
        regs.map((r) => r.student),
        {
          title: `Event Marked as ${eventStatus.charAt(0).toUpperCase() + eventStatus.slice(1)}`,
          message: `"${event.title}" status has been updated to ${eventStatus}.`,
          type: eventStatus === 'cancelled' ? 'warning' : 'info',
          relatedEvent: event._id,
        }
      );
    }

    res.json({ message: `Event status updated to ${eventStatus}.`, event });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/events/:id/approval (Admin only)
router.patch('/:id/approval', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'Invalid approval status.' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    event.approvalStatus = approvalStatus;
    event.rejectionReason = approvalStatus === 'rejected' ? rejectionReason || 'Did not meet guidelines.' : '';
    if (approvalStatus === 'approved' && event.eventStatus === 'cancelled') {
      event.eventStatus = 'upcoming';
    }
    await event.save();

    await Notification.create({
      user: event.organizer,
      title:
        approvalStatus === 'approved'
          ? 'Event Approved!'
          : approvalStatus === 'rejected'
            ? 'Event Rejected'
            : 'Event Returned to Pending',
      message:
        approvalStatus === 'approved'
          ? `Your event "${event.title}" has been approved and is now visible to students.`
          : approvalStatus === 'rejected'
            ? `Your event "${event.title}" was rejected. Reason: ${event.rejectionReason}`
            : `Your event "${event.title}" status was set back to pending review.`,
      type: approvalStatus === 'approved' ? 'success' : approvalStatus === 'rejected' ? 'error' : 'info',
      relatedEvent: event._id,
    });

    const populated = await Event.findById(event._id)
      .populate('category', 'name slug color icon')
      .populate('organizer', 'name email department');

    res.json({ message: `Event ${approvalStatus}.`, event: populated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/events/:id (Organizer owner or Admin)
router.delete('/:id', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete events you created.' });
    }

    const regs = await Registration.find({ event: event._id, status: 'registered' }).select(
      'student'
    );
    if (regs.length > 0) {
      await notifyUsers(
        regs.map((r) => r.student),
        {
          title: 'Event Removed',
          message: `The event "${event.title}" has been removed by the ${req.user.role}.`,
          type: 'warning',
        }
      );
    }

    await Registration.deleteMany({ event: event._id });
    await Event.findByIdAndDelete(event._id);

    res.json({ message: 'Event deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

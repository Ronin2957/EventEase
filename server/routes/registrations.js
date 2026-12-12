const express = require('express');
const crypto = require('crypto');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const createTicketCode = () => {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EVT-${random}`;
};

// POST /api/registrations (Student)
router.post('/', protect, authorize('student'), async (req, res, next) => {
  try {
    const { eventId, notes } = req.body;
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID is required.' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (event.approvalStatus !== 'approved') {
      return res.status(400).json({ message: 'Cannot register for an unapproved event.' });
    }

    if (event.eventStatus === 'cancelled' || event.eventStatus === 'completed') {
      return res.status(400).json({
        message: `Registration is closed because this event is ${event.eventStatus}.`,
      });
    }

    const existing = await Registration.findOne({
      event: event._id,
      student: req.user._id,
    });

    if (existing && existing.status === 'registered') {
      return res.status(409).json({ message: 'You are already registered for this event.' });
    }

    if (event.registeredCount >= event.capacity) {
      return res.status(400).json({ message: 'Sorry, this event has reached full capacity.' });
    }

    let registration;
    if (existing) {
      existing.status = 'registered';
      existing.registeredAt = new Date();
      existing.cancelledAt = null;
      existing.ticketCode = createTicketCode();
      if (notes !== undefined) existing.notes = notes;
      registration = await existing.save();
    } else {
      registration = await Registration.create({
        event: event._id,
        student: req.user._id,
        status: 'registered',
        ticketCode: createTicketCode(),
        notes: notes || '',
      });
    }

    event.registeredCount += 1;
    await event.save();

    await Notification.create([
      {
        user: req.user._id,
        title: 'Registration Confirmed',
        message: `You are registered for "${event.title}". Ticket code: ${registration.ticketCode}.`,
        type: 'success',
        relatedEvent: event._id,
      },
      {
        user: event.organizer,
        title: 'New Student Registration',
        message: `${req.user.name} registered for "${event.title}" (${event.registeredCount}/${event.capacity}).`,
        type: 'info',
        relatedEvent: event._id,
      },
    ]);

    const populated = await Registration.findById(registration._id).populate({
      path: 'event',
      populate: [
        { path: 'category', select: 'name slug color icon' },
        { path: 'organizer', select: 'name email department' },
      ],
    });

    res.status(201).json({
      message: 'Successfully registered for the event!',
      registration: populated,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/registrations/my (Student)
router.get('/my', protect, authorize('student'), async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { student: req.user._id };
    if (status && status !== 'all') {
      filter.status = status;
    }

    const registrations = await Registration.find(filter)
      .populate({
        path: 'event',
        populate: [
          { path: 'category', select: 'name slug color icon' },
          { path: 'organizer', select: 'name email department' },
        ],
      })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ registrations });
  } catch (error) {
    next(error);
  }
});

// GET /api/registrations/event/:eventId (Organizer owner or Admin)
router.get('/event/:eventId', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    if (req.user.role !== 'admin' && String(event.organizer) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'You can only view registrations for events you created.',
      });
    }

    const registrations = await Registration.find({ event: event._id })
      .populate('student', 'name email department collegeId phone')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      event: {
        id: event._id,
        title: event.title,
        capacity: event.capacity,
        registeredCount: event.registeredCount,
      },
      registrations,
    });
  } catch (error) {
    next(error);
  }
});

const handleCancelRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found.' });
    }

    if (String(registration.student) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to cancel this registration.' });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({ message: 'Registration is already cancelled.' });
    }

    registration.status = 'cancelled';
    registration.cancelledAt = new Date();
    await registration.save();

    const event = await Event.findById(registration.event);
    if (event && event.registeredCount > 0) {
      event.registeredCount -= 1;
      await event.save();
    }

    if (event) {
      await Notification.create({
        user: registration.student,
        title: 'Registration Cancelled',
        message: `Your registration for "${event.title}" (${registration.ticketCode}) has been cancelled.`,
        type: 'warning',
        relatedEvent: event._id,
      });
    }

    res.json({
      message: 'Registration cancelled successfully.',
      registration,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/registrations/:id/cancel & DELETE /api/registrations/:id
router.patch('/:id/cancel', protect, authorize('student', 'admin'), handleCancelRegistration);
router.delete('/:id', protect, authorize('student', 'admin'), handleCancelRegistration);

module.exports = router;

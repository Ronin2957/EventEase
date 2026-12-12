const express = require('express');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

// GET /api/admin/stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      studentsCount,
      organizersCount,
      adminsCount,
      totalEvents,
      pendingEvents,
      approvedEvents,
      rejectedEvents,
      activeRegistrations,
      totalCategories,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer' }),
      User.countDocuments({ role: 'admin' }),
      Event.countDocuments(),
      Event.countDocuments({ approvalStatus: 'pending' }),
      Event.countDocuments({ approvalStatus: 'approved' }),
      Event.countDocuments({ approvalStatus: 'rejected' }),
      Registration.countDocuments({ status: 'registered' }),
      Category.countDocuments(),
    ]);

    res.json({
      stats: {
        users: {
          total: totalUsers,
          students: studentsCount,
          organizers: organizersCount,
          admins: adminsCount,
        },
        events: {
          total: totalEvents,
          pending: pendingEvents,
          approved: approvedEvents,
          rejected: rejectedEvents,
        },
        activeRegistrations,
        totalCategories,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};
    if (role && role !== 'all') {
      filter.role = role;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }, { collegeId: regex }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (String(user._id) === String(req.user._id)) {
      if (isActive === false || (role && role !== 'admin')) {
        return res.status(400).json({
          message: 'You cannot deactivate or demote your own admin account.',
        });
      }
    }

    if (role && ['student', 'organizer', 'admin'].includes(role)) {
      user.role = role;
    }
    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();

    res.json({
      message: 'User updated successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        collegeId: user.collegeId,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Decrement registered counts for events where user had active registrations
    const activeRegs = await Registration.find({ student: user._id, status: 'registered' });
    for (const reg of activeRegs) {
      await Event.updateOne(
        { _id: reg.event, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      );
    }

    await Registration.deleteMany({ student: user._id });
    await Notification.deleteMany({ user: user._id });
    await User.findByIdAndDelete(user._id);

    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const express = require('express');
const Category = require('../models/Category');
const Event = require('../models/Event');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories
router.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const counts = await Event.aggregate([
      { $match: { approvalStatus: 'approved', eventStatus: { $ne: 'cancelled' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    counts.forEach((item) => {
      countMap[String(item._id)] = item.count;
    });

    const enriched = categories.map((cat) => ({
      ...cat,
      eventCount: countMap[String(cat._id)] || 0,
    }));

    res.json({ categories: enriched });
  } catch (error) {
    next(error);
  }
});

// POST /api/categories (Admin)
router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, description, color, icon } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
    if (existing) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description || '',
      color: color || '#4f46e5',
      icon: icon || 'calendar',
    });

    res.status(201).json({ message: 'Category created.', category });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/categories/:id (Admin)
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const inUse = await Event.countDocuments({ category: req.params.id });
    if (inUse > 0) {
      return res.status(400).json({
        message: 'Cannot delete category that is assigned to existing events.',
      });
    }
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Category not found.' });
    }
    res.json({ message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

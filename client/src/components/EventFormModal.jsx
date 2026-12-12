import React, { useEffect, useState } from 'react';

const EventFormModal = ({ isOpen, onClose, onSubmit, categories, initialData, submitting }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    date: '',
    time: '',
    venue: '',
    capacity: 100,
    tags: '',
  });

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || '',
        description: initialData.description || '',
        category: initialData.category?._id || initialData.category || '',
        date: initialData.date ? new Date(initialData.date).toISOString().split('T')[0] : '',
        time: initialData.time || '',
        venue: initialData.venue || '',
        capacity: initialData.capacity || 100,
        tags: Array.isArray(initialData.tags) ? initialData.tags.join(', ') : '',
      });
    } else {
      setForm({
        title: '',
        description: '',
        category: categories[0]?._id || '',
        date: '',
        time: '10:00 AM',
        venue: '',
        capacity: 100,
        tags: '',
      });
    }
  }, [initialData, categories, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      capacity: Number(form.capacity),
    });
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-top">
          <h2>{initialData ? 'Edit Event' : 'Create Event'}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="ev-title">Event Title</label>
            <input
              id="ev-title"
              name="title"
              className="field"
              placeholder="Enter event title"
              value={form.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="ev-category">Category</label>
              <select
                id="ev-category"
                name="category"
                className="field"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Select category
                </option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row">
              <label htmlFor="ev-capacity">Max Capacity</label>
              <input
                id="ev-capacity"
                name="capacity"
                type="number"
                min="1"
                max="10000"
                className="field"
                value={form.capacity}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="ev-date">Date</label>
              <input
                id="ev-date"
                name="date"
                type="date"
                className="field"
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <label htmlFor="ev-time">Time</label>
              <input
                id="ev-time"
                name="time"
                className="field"
                placeholder="e.g. 10:00 AM"
                value={form.time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="ev-venue">Venue</label>
            <input
              id="ev-venue"
              name="venue"
              className="field"
              placeholder="e.g. Main Auditorium"
              value={form.venue}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="ev-desc">Description</label>
            <textarea
              id="ev-desc"
              name="description"
              rows="4"
              className="field"
              placeholder="Enter event details..."
              value={form.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="ev-tags">Tags (comma separated)</label>
            <input
              id="ev-tags"
              name="tags"
              className="field"
              placeholder="coding, workshop, tech"
              value={form.tags}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-blue" disabled={submitting}>
              {submitting ? 'Saving...' : initialData ? 'Update Event' : 'Submit Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventFormModal;

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';

const HomePage = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [eventStatus, setEventStatus] = useState('all');
  const [sort, setSort] = useState('date_asc');
  const [loading, setLoading] = useState(true);

  const loadCategories = useCallback(async () => {
    try {
      const data = await apiRequest('/categories');
      setCategories(data.categories || []);
    } catch {
      // ignore
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (eventStatus !== 'all') params.set('eventStatus', eventStatus);
      params.set('sort', sort);

      const data = await apiRequest(`/events?${params.toString()}`);
      setEvents(data.events || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, eventStatus, sort]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEvents();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadEvents]);

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>Campus Events</h1>
          <p>Browse approved college events, filter by category, and register online.</p>
        </div>
        <div>
          {!user ? (
            <Link to="/login" className="btn btn-blue">
              Login to Register
            </Link>
          ) : user.role === 'student' ? (
            <Link to="/student" className="btn btn-blue">
              My Registrations
            </Link>
          ) : user.role === 'organizer' ? (
            <Link to="/organizer" className="btn btn-blue">
              Manage My Events
            </Link>
          ) : (
            <Link to="/admin" className="btn btn-blue">
              Admin Panel
            </Link>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="filters-row">
          <input
            type="text"
            className="field input-search"
            placeholder="Search events by title, venue, or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="field field-sm"
            value={eventStatus}
            onChange={(e) => setEventStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            className="field field-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort events"
          >
            <option value="date_asc">Soonest First</option>
            <option value="popular">Most Popular</option>
            <option value="newest">Newest Added</option>
            <option value="date_desc">Latest Date</option>
          </select>
        </div>

        <div className="category-tabs">
          <button
            type="button"
            className={`cat-tab ${selectedCategory === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedCategory('all')}
          >
            All ({events.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              className={`cat-tab ${selectedCategory === cat._id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat._id)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="empty-box">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="empty-box">
          <p>No events found matching your filters.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {events.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
};

export default HomePage;

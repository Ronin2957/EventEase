import React from 'react';
import { Link } from 'react-router-dom';

const STATUS_TAG = {
  upcoming: 'tag-blue',
  ongoing: 'tag-green',
  completed: '',
  cancelled: 'tag-red',
};

const EventCard = ({ event }) => {
  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const seatsLeft = Math.max(0, event.capacity - event.registeredCount);

  return (
    <div className="event-box">
      <div className="event-box-top">
        <span className="tag">{event.category?.name || 'General'}</span>
        <div>
          {event.myRegistration?.status === 'registered' && (
            <span className="tag tag-green" style={{ marginRight: 6 }}>
              Registered
            </span>
          )}
          <span className={`tag ${STATUS_TAG[event.eventStatus] || ''}`}>
            {event.eventStatus}
          </span>
        </div>
      </div>

      <h3>
        <Link to={`/events/${event._id}`} style={{ color: '#111827' }}>
          {event.title}
        </Link>
      </h3>

      <p className="event-box-desc">{event.description}</p>

      <div className="event-box-info">
        <div>
          <strong>Date:</strong> {formattedDate} at {event.time}
        </div>
        <div>
          <strong>Venue:</strong> {event.venue}
        </div>
        <div>
          <strong>Seats:</strong> {event.registeredCount} / {event.capacity} ({seatsLeft} left)
        </div>
      </div>

      <div className="event-box-foot">
        <span>Organizer: {event.organizer?.name || 'Staff'}</span>
        <Link to={`/events/${event._id}`} className="btn btn-blue btn-sm">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default EventCard;

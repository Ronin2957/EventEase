import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EventDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadEvent = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/events/${id}`);
      setEvent(data.event);
    } catch (err) {
      showToast(err.message, 'error');
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleRegister = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/registrations', {
        method: 'POST',
        body: JSON.stringify({ eventId: event._id, notes }),
      });
      showToast(res.message, 'success');
      setNotes('');
      await Promise.all([loadEvent(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!event?.myRegistration?.registrationId) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/registrations/${event.myRegistration.registrationId}/cancel`, {
        method: 'PATCH',
      });
      showToast(res.message, 'info');
      await Promise.all([loadEvent(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="page-wrap">
        <div className="empty-box">Loading event details...</div>
      </div>
    );
  }

  if (!event) return null;

  const isRegistered = event.myRegistration?.status === 'registered';
  const seatsLeft = Math.max(0, event.capacity - event.registeredCount);
  const registrationClosed =
    event.approvalStatus !== 'approved' ||
    event.eventStatus === 'cancelled' ||
    event.eventStatus === 'completed';

  return (
    <div className="page-wrap">
      <div style={{ marginBottom: 14 }}>
        <Link to="/" className="btn btn-sm">
          ← Back to Events
        </Link>
      </div>

      <div className="panel" style={{ padding: 22 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span className="tag">{event.category?.name}</span>
          <span className="tag tag-blue">{event.eventStatus}</span>
          {event.approvalStatus !== 'approved' && (
            <span className="tag tag-yellow">Approval: {event.approvalStatus}</span>
          )}
        </div>

        <h1 style={{ fontSize: 24, marginBottom: 12 }}>{event.title}</h1>

        <p style={{ color: '#374151', whiteSpace: 'pre-line', marginBottom: 18 }}>
          {event.description}
        </p>

        <table className="data-table" style={{ maxWidth: 680, marginBottom: 18, minWidth: 300 }}>
          <tbody>
            <tr>
              <th style={{ width: 150 }}>Date</th>
              <td>
                {new Date(event.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </td>
            </tr>
            <tr>
              <th>Time</th>
              <td>{event.time}</td>
            </tr>
            <tr>
              <th>Venue</th>
              <td>{event.venue}</td>
            </tr>
            <tr>
              <th>Capacity</th>
              <td>
                {event.registeredCount} registered / {event.capacity} total ({seatsLeft} seats left)
              </td>
            </tr>
            <tr>
              <th>Organizer</th>
              <td>
                {event.organizer?.name} ({event.organizer?.department || 'Campus Club'}) —{' '}
                {event.organizer?.email}
              </td>
            </tr>
            {event.tags?.length > 0 && (
              <tr>
                <th>Tags</th>
                <td>{event.tags.join(', ')}</td>
              </tr>
            )}
          </tbody>
        </table>

        {isRegistered ? (
          <div className="notice notice-success" style={{ maxWidth: 520 }}>
            <div>
              <strong>You are registered for this event.</strong>
            </div>
            <div style={{ marginTop: 4 }}>
              Ticket Code: <code>{event.myRegistration.ticketCode}</code>
            </div>
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                onClick={handleCancel}
                disabled={busy}
                className="btn btn-red btn-sm"
              >
                {busy ? 'Cancelling...' : 'Cancel Registration'}
              </button>
            </div>
          </div>
        ) : registrationClosed ? (
          <div className="notice notice-error" style={{ maxWidth: 520 }}>
            Registration is closed (Event Status: {event.eventStatus}, Approval:{' '}
            {event.approvalStatus}).
          </div>
        ) : !user ? (
          <div className="notice notice-info" style={{ maxWidth: 520 }}>
            <p style={{ marginBottom: 8 }}>Please log in with a student account to register.</p>
            <Link to="/login" className="btn btn-blue btn-sm">
              Login to Register
            </Link>
          </div>
        ) : user.role !== 'student' ? (
          <div className="notice notice-info" style={{ maxWidth: 520 }}>
            Logged in as <strong>{user.role}</strong>. Only student accounts can register for
            events.
          </div>
        ) : seatsLeft === 0 ? (
          <button type="button" disabled className="btn">
            Event Full
          </button>
        ) : (
          <div style={{ maxWidth: 460 }}>
            <div className="form-row">
              <label htmlFor="reg-notes">Note / Team Name (optional)</label>
              <input
                id="reg-notes"
                className="field"
                placeholder="e.g. Team Alpha"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <button type="button" onClick={handleRegister} disabled={busy} className="btn btn-blue">
              {busy ? 'Registering...' : 'Register for Event'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventDetailsPage;

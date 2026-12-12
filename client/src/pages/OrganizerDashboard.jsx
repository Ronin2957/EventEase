import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EventFormModal from '../components/EventFormModal';

const APPROVAL_TAG = {
  approved: 'tag-green',
  pending: 'tag-yellow',
  rejected: 'tag-red',
};

const OrganizerDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [attendeesModal, setAttendeesModal] = useState({
    open: false,
    eventTitle: '',
    registrations: [],
    loading: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, catRes] = await Promise.all([
        apiRequest('/events?scope=mine&sort=newest'),
        apiRequest('/categories'),
      ]);
      setEvents(evRes.events || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveEvent = async (payload) => {
    setSubmitting(true);
    try {
      if (editingEvent) {
        const res = await apiRequest(`/events/${editingEvent._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(res.message, 'success');
      } else {
        const res = await apiRequest('/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(res.message, 'success');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (eventId, nextStatus) => {
    try {
      const res = await apiRequest(`/events/${eventId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ eventStatus: nextStatus }),
      });
      showToast(res.message, 'success');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (eventId, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      const res = await apiRequest(`/events/${eventId}`, { method: 'DELETE' });
      showToast(res.message, 'info');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleViewAttendees = async (ev) => {
    setAttendeesModal({
      open: true,
      eventTitle: ev.title,
      registrations: [],
      loading: true,
    });
    try {
      const data = await apiRequest(`/registrations/event/${ev._id}`);
      setAttendeesModal({
        open: true,
        eventTitle: ev.title,
        registrations: data.registrations || [],
        loading: false,
      });
    } catch (err) {
      showToast(err.message, 'error');
      setAttendeesModal((prev) => ({ ...prev, open: false, loading: false }));
    }
  };

  const approvedCount = events.filter((e) => e.approvalStatus === 'approved').length;
  const pendingCount = events.filter((e) => e.approvalStatus === 'pending').length;
  const totalSignups = events.reduce((sum, e) => sum + (e.registeredCount || 0), 0);

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>Organizer Dashboard</h1>
          <p>
            Manage events for {user?.name} ({user?.department || 'Campus'})
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setModalOpen(true);
          }}
          className="btn btn-blue"
        >
          + Create Event
        </button>
      </div>

      <div className="summary-row">
        <div className="summary-box">
          <div className="summary-num">{events.length}</div>
          <div className="summary-txt">My Events</div>
        </div>
        <div className="summary-box">
          <div className="summary-num">{approvedCount}</div>
          <div className="summary-txt">Approved</div>
        </div>
        <div className="summary-box">
          <div className="summary-num">{pendingCount}</div>
          <div className="summary-txt">Pending Approval</div>
        </div>
        <div className="summary-box">
          <div className="summary-num">{totalSignups}</div>
          <div className="summary-txt">Total Registrations</div>
        </div>
      </div>

      {loading ? (
        <div className="empty-box">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="empty-box">
          <p style={{ marginBottom: 10 }}>You have not created any events yet.</p>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
            className="btn btn-blue btn-sm"
          >
            Create First Event
          </button>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Date & Venue</th>
                <th>Approval</th>
                <th>Status</th>
                <th>Registrations</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td>
                    <Link to={`/events/${ev._id}`} style={{ fontWeight: 600 }}>
                      {ev.title}
                    </Link>
                    {ev.approvalStatus === 'rejected' && ev.rejectionReason && (
                      <div style={{ fontSize: 12, color: '#991b1b', marginTop: 3 }}>
                        Rejected: {ev.rejectionReason}
                      </div>
                    )}
                  </td>
                  <td>{ev.category?.name}</td>
                  <td>
                    <div>
                      {new Date(ev.date).toLocaleDateString()} ({ev.time})
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{ev.venue}</div>
                  </td>
                  <td>
                    <span className={`tag ${APPROVAL_TAG[ev.approvalStatus] || ''}`}>
                      {ev.approvalStatus}
                    </span>
                  </td>
                  <td>
                    <select
                      className="field"
                      style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                      value={ev.eventStatus}
                      onChange={(e) => handleStatusChange(ev._id, e.target.value)}
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleViewAttendees(ev)}
                      className="btn btn-sm"
                    >
                      View ({ev.registeredCount}/{ev.capacity})
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setModalOpen(true);
                        }}
                        className="btn btn-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev._id, ev.title)}
                        className="btn btn-red btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
        categories={categories}
        initialData={editingEvent}
        submitting={submitting}
      />

      {attendeesModal.open && (
        <div
          className="modal-bg"
          onClick={() => setAttendeesModal((prev) => ({ ...prev, open: false }))}
        >
          <div className="modal-box" style={{ maxWidth: 700 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <div>
                <h3>Registered Students</h3>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{attendeesModal.eventTitle}</div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setAttendeesModal((prev) => ({ ...prev, open: false }))}
              >
                Close
              </button>
            </div>

            {attendeesModal.loading ? (
              <p>Loading attendees...</p>
            ) : attendeesModal.registrations.length === 0 ? (
              <p style={{ color: '#4b5563' }}>No students registered yet.</p>
            ) : (
              <div className="table-scroll">
                <table className="data-table" style={{ minWidth: 460 }}>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Department / ID</th>
                      <th>Ticket</th>
                      <th>Status</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendeesModal.registrations.map((r) => (
                      <tr key={r._id}>
                        <td>
                          <div>
                            <strong>{r.student?.name}</strong>
                          </div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>{r.student?.email}</div>
                        </td>
                        <td>
                          <div>{r.student?.department || '-'}</div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {r.student?.collegeId || ''}
                          </div>
                        </td>
                        <td>
                          <code>{r.ticketCode}</code>
                        </td>
                        <td>
                          <span
                            className={`tag ${r.status === 'registered' ? 'tag-green' : 'tag-red'}`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td>{r.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizerDashboard;

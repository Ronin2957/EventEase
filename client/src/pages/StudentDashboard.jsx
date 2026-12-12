import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const StudentDashboard = () => {
  const { user, refreshUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [filter, setFilter] = useState('registered');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/registrations/my');
      setRegistrations(data.registrations || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleCancel = async (regId) => {
    setBusyId(regId);
    try {
      const res = await apiRequest(`/registrations/${regId}/cancel`, { method: 'PATCH' });
      showToast(res.message, 'info');
      await Promise.all([loadRegistrations(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const activeRegs = registrations.filter((r) => r.status === 'registered');
  const cancelledRegs = registrations.filter((r) => r.status === 'cancelled');
  const displayed =
    filter === 'all' ? registrations : filter === 'registered' ? activeRegs : cancelledRegs;

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>My Registrations</h1>
          <p>Logged in as {user?.name} ({user?.department || 'Student'})</p>
        </div>
        <Link to="/" className="btn btn-blue">
          Browse Events
        </Link>
      </div>

      <div className="summary-row">
        <div className="summary-box">
          <div className="summary-num">{activeRegs.length}</div>
          <div className="summary-txt">Active Registrations</div>
        </div>
        <div className="summary-box">
          <div className="summary-num">{cancelledRegs.length}</div>
          <div className="summary-txt">Cancelled</div>
        </div>
        <div className="summary-box">
          <div className="summary-num">{registrations.length}</div>
          <div className="summary-txt">Total History</div>
        </div>
      </div>

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-link ${filter === 'registered' ? 'active' : ''}`}
          onClick={() => setFilter('registered')}
        >
          Active ({activeRegs.length})
        </button>
        <button
          type="button"
          className={`tab-link ${filter === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled ({cancelledRegs.length})
        </button>
        <button
          type="button"
          className={`tab-link ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({registrations.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-box">Loading registrations...</div>
      ) : displayed.length === 0 ? (
        <div className="empty-box">
          <p style={{ marginBottom: 10 }}>No registrations found in this tab.</p>
          <Link to="/" className="btn btn-blue btn-sm">
            Browse Approved Events
          </Link>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Date & Venue</th>
                <th>Ticket Code</th>
                <th>Event Status</th>
                <th>Registration</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((reg) => (
                <tr key={reg._id}>
                  <td>
                    {reg.event ? (
                      <Link to={`/events/${reg.event._id}`} style={{ fontWeight: 600 }}>
                        {reg.event.title}
                      </Link>
                    ) : (
                      <span>Removed Event</span>
                    )}
                    {reg.notes && (
                      <div style={{ fontSize: 12, color: '#6b7280' }}>Note: {reg.notes}</div>
                    )}
                  </td>
                  <td>{reg.event?.category?.name || '-'}</td>
                  <td>
                    {reg.event ? (
                      <>
                        <div>
                          {new Date(reg.event.date).toLocaleDateString()} ({reg.event.time})
                        </div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{reg.event.venue}</div>
                      </>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    <code>{reg.ticketCode}</code>
                  </td>
                  <td>
                    <span className="tag tag-blue">{reg.event?.eventStatus || 'unknown'}</span>
                  </td>
                  <td>
                    <span
                      className={`tag ${
                        reg.status === 'registered' ? 'tag-green' : 'tag-red'
                      }`}
                    >
                      {reg.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {reg.event && (
                        <Link to={`/events/${reg.event._id}`} className="btn btn-sm">
                          View
                        </Link>
                      )}
                      {reg.status === 'registered' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(reg._id)}
                          disabled={busyId === reg._id}
                          className="btn btn-red btn-sm"
                        >
                          {busyId === reg._id ? '...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;

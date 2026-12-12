import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';

const APPROVAL_TAG = {
  approved: 'tag-green',
  pending: 'tag-yellow',
  rejected: 'tag-red',
};

const AdminDashboard = () => {
  const { showToast } = useToast();

  const [tab, setTab] = useState('pending');
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [rejectModal, setRejectModal] = useState({
    open: false,
    eventId: null,
    title: '',
    reason: '',
  });
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, eventsRes, usersRes, catsRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/events?scope=all&sort=newest'),
        apiRequest('/admin/users'),
        apiRequest('/categories'),
      ]);
      setStats(statsRes.stats);
      setEvents(eventsRes.events || []);
      setUsers(usersRes.users || []);
      setCategories(catsRes.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApproval = async (eventId, approvalStatus, rejectionReason = '') => {
    try {
      const res = await apiRequest(`/events/${eventId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus, rejectionReason }),
      });
      showToast(res.message, approvalStatus === 'approved' ? 'success' : 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleEventStatus = async (eventId, eventStatus) => {
    try {
      const res = await apiRequest(`/events/${eventId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ eventStatus }),
      });
      showToast(res.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteEvent = async (eventId, title) => {
    if (!window.confirm(`Delete event "${title}"?`)) return;
    try {
      const res = await apiRequest(`/events/${eventId}`, { method: 'DELETE' });
      showToast(res.message, 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUserUpdate = async (userId, updates) => {
    try {
      const res = await apiRequest(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      showToast(res.message, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"?`)) return;
    try {
      const res = await apiRequest(`/admin/users/${userId}`, { method: 'DELETE' });
      showToast(res.message, 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/categories', {
        method: 'POST',
        body: JSON.stringify(newCategory),
      });
      showToast(res.message, 'success');
      setNewCategory({ name: '', description: '' });
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Delete category "${name}"?`)) return;
    try {
      const res = await apiRequest(`/categories/${id}`, { method: 'DELETE' });
      showToast(res.message, 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const pendingEvents = events.filter((e) => e.approvalStatus === 'pending');

  const filteredUsers = users.filter((u) => {
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>Admin Control Panel</h1>
          <p>Approve submitted events, manage event statuses, users, and categories.</p>
        </div>
      </div>

      {stats && (
        <div className="summary-row">
          <div className="summary-box">
            <div className="summary-num">{stats.events.pending}</div>
            <div className="summary-txt">Pending Approvals</div>
          </div>
          <div className="summary-box">
            <div className="summary-num">{stats.events.total}</div>
            <div className="summary-txt">Total Events</div>
          </div>
          <div className="summary-box">
            <div className="summary-num">{stats.users.total}</div>
            <div className="summary-txt">Total Users</div>
          </div>
          <div className="summary-box">
            <div className="summary-num">{stats.activeRegistrations}</div>
            <div className="summary-txt">Active Registrations</div>
          </div>
        </div>
      )}

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-link ${tab === 'pending' ? 'active' : ''}`}
          onClick={() => setTab('pending')}
        >
          Pending Approvals ({pendingEvents.length})
        </button>
        <button
          type="button"
          className={`tab-link ${tab === 'events' ? 'active' : ''}`}
          onClick={() => setTab('events')}
        >
          All Events ({events.length})
        </button>
        <button
          type="button"
          className={`tab-link ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          Users ({users.length})
        </button>
        <button
          type="button"
          className={`tab-link ${tab === 'categories' ? 'active' : ''}`}
          onClick={() => setTab('categories')}
        >
          Categories ({categories.length})
        </button>
      </div>

      {loading ? (
        <div className="empty-box">Loading admin data...</div>
      ) : tab === 'pending' ? (
        pendingEvents.length === 0 ? (
          <div className="empty-box">No pending events to review.</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Organizer</th>
                  <th>Category</th>
                  <th>Date & Venue</th>
                  <th>Capacity</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingEvents.map((ev) => (
                  <tr key={ev._id}>
                    <td>
                      <Link to={`/events/${ev._id}`} style={{ fontWeight: 600 }}>
                        {ev.title}
                      </Link>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>
                        {ev.description.slice(0, 85)}...
                      </div>
                    </td>
                    <td>
                      <div>{ev.organizer?.name}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>
                        {ev.organizer?.department}
                      </div>
                    </td>
                    <td>{ev.category?.name}</td>
                    <td>
                      <div>
                        {new Date(ev.date).toLocaleDateString()} ({ev.time})
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{ev.venue}</div>
                    </td>
                    <td>{ev.capacity}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleApproval(ev._id, 'approved')}
                          className="btn btn-green btn-sm"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRejectModal({
                              open: true,
                              eventId: ev._id,
                              title: ev.title,
                              reason: '',
                            })
                          }
                          className="btn btn-red btn-sm"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'events' ? (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Organizer</th>
                <th>Category</th>
                <th>Approval</th>
                <th>Status</th>
                <th>Registered</th>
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
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {new Date(ev.date).toLocaleDateString()} • {ev.venue}
                    </div>
                  </td>
                  <td>{ev.organizer?.name}</td>
                  <td>{ev.category?.name}</td>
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
                      onChange={(e) => handleEventStatus(ev._id, e.target.value)}
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    {ev.registeredCount} / {ev.capacity}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {ev.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleApproval(ev._id, 'approved')}
                          className="btn btn-green btn-sm"
                        >
                          Approve
                        </button>
                      )}
                      {ev.approvalStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() =>
                            setRejectModal({
                              open: true,
                              eventId: ev._id,
                              title: ev.title,
                              reason: '',
                            })
                          }
                          className="btn btn-sm"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev._id, ev.title)}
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
      ) : tab === 'users' ? (
        <>
          <div className="panel">
            <div className="filters-row">
              <input
                className="field input-search"
                placeholder="Search users by name, email, or department..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
              <select
                className="field field-sm"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="organizer">Organizers</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name & Email</th>
                  <th>Department / ID</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div>
                        <strong>{u.name}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{u.email}</div>
                    </td>
                    <td>
                      <div>{u.department || '-'}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{u.collegeId || ''}</div>
                    </td>
                    <td>
                      <select
                        className="field"
                        style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                        value={u.role}
                        onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="organizer">Organizer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`tag ${u.isActive ? 'tag-green' : 'tag-red'}`}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => handleUserUpdate(u._id, { isActive: !u.isActive })}
                          className="btn btn-sm"
                        >
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u._id, u.name)}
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
        </>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
          }}
        >
          <div className="panel">
            <h3 style={{ marginBottom: 12 }}>Add New Category</h3>
            <form onSubmit={handleCreateCategory}>
              <div className="form-row">
                <label htmlFor="cat-name">Category Name</label>
                <input
                  id="cat-name"
                  className="field"
                  placeholder="e.g. Robotics"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="cat-desc">Description</label>
                <input
                  id="cat-desc"
                  className="field"
                  placeholder="Short description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-blue">
                Add Category
              </button>
            </form>
          </div>

          <div className="table-scroll">
            <table className="data-table" style={{ minWidth: 360 }}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Events</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat._id}>
                    <td>
                      <div>
                        <strong>{cat.name}</strong>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{cat.description}</div>
                    </td>
                    <td>{cat.eventCount || 0}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat._id, cat.name)}
                        className="btn btn-red btn-sm"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rejectModal.open && (
        <div
          className="modal-bg"
          onClick={() => setRejectModal({ open: false, eventId: null, title: '', reason: '' })}
        >
          <div className="modal-box" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <h3>Reject Event</h3>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setRejectModal({ open: false, eventId: null, title: '', reason: '' })}
              >
                Close
              </button>
            </div>
            <p style={{ marginBottom: 10 }}>
              Rejecting: <strong>{rejectModal.title}</strong>
            </p>
            <div className="form-row">
              <label htmlFor="reject-reason">Reason</label>
              <textarea
                id="reject-reason"
                rows={3}
                className="field"
                placeholder="Enter reason for organizer..."
                value={rejectModal.reason}
                onChange={(e) => setRejectModal((p) => ({ ...p, reason: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn"
                onClick={() => setRejectModal({ open: false, eventId: null, title: '', reason: '' })}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-red"
                onClick={async () => {
                  await handleApproval(rejectModal.eventId, 'rejected', rejectModal.reason);
                  setRejectModal({ open: false, eventId: null, title: '', reason: '' });
                }}
              >
                Reject Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

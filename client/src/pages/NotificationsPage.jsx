import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TYPE_TAG = {
  success: 'tag-green',
  warning: 'tag-yellow',
  error: 'tag-red',
  info: 'tag-blue',
};

const NotificationsPage = () => {
  const { refreshUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/notifications');
      setNotifications(data.notifications || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      await Promise.all([loadNotifications(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest('/notifications/read-all', { method: 'PATCH' });
      showToast(res.message, 'success');
      await Promise.all([loadNotifications(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/notifications/${id}`, { method: 'DELETE' });
      await Promise.all([loadNotifications(), refreshUnreadCount()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p>Updates about your registrations, event approvals, and schedule changes.</p>
        </div>
        {notifications.some((n) => !n.isRead) && (
          <button type="button" onClick={handleMarkAllRead} className="btn">
            Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty-box">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="empty-box">No notifications yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map((n) => (
            <div
              key={n._id}
              className="panel"
              style={{
                marginBottom: 0,
                borderLeft: n.isRead ? '1px solid #d1d5db' : '4px solid #1d4ed8',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className={`tag ${TYPE_TAG[n.type] || 'tag-blue'}`}>{n.type}</span>
                  <strong>{n.title}</strong>
                  {!n.isRead && <span className="tag tag-blue">Unread</span>}
                </div>
                <p style={{ color: '#374151', fontSize: 13 }}>{n.message}</p>
                <div style={{ marginTop: 6, fontSize: 12, color: '#6b7280', display: 'flex', gap: 12 }}>
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.relatedEvent && <Link to={`/events/${n.relatedEvent._id}`}>View Event</Link>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="btn btn-sm"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(n._id)}
                  className="btn btn-red btn-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;

import React, { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    collegeId: user?.collegeId || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      updateUser(res.user);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-wrap">
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <p>Role: {user?.role}</p>
        </div>
      </div>

      <div className="panel" style={{ maxWidth: 520 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>Email</label>
            <input className="field" value={user?.email || ''} disabled />
          </div>

          <div className="form-row">
            <label htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              className="field"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="prof-dept">Department</label>
              <input
                id="prof-dept"
                className="field"
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
              />
            </div>

            <div className="form-row">
              <label htmlFor="prof-id">Roll / ID Number</label>
              <input
                id="prof-id"
                className="field"
                value={form.collegeId}
                onChange={(e) => setForm((p) => ({ ...p, collegeId: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              className="field"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>

          <button type="submit" className="btn btn-blue" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;

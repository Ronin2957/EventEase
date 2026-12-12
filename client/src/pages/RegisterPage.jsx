import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    department: 'Computer Science',
    collegeId: '',
    phone: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      showToast('Account created successfully.', 'success');
      navigate(user.role === 'organizer' ? '/organizer' : '/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrap">
      <div className="auth-box" style={{ maxWidth: 520 }}>
        <h2 style={{ marginBottom: 4 }}>Create Account</h2>
        <p style={{ color: '#4b5563', fontSize: 13, marginBottom: 16 }}>
          Register as a Student or Event Organizer.
        </p>

        {error && <div className="notice notice-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              name="name"
              className="field"
              placeholder="Rohan Verma"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="field"
                placeholder="rohan@gmail.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <label htmlFor="reg-role">Role</label>
              <select
                id="reg-role"
                name="role"
                className="field"
                value={form.role}
                onChange={handleChange}
              >
                <option value="student">Student</option>
                <option value="organizer">Organizer</option>
              </select>
            </div>
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="reg-dept">Department</label>
              <input
                id="reg-dept"
                name="department"
                className="field"
                value={form.department}
                onChange={handleChange}
              />
            </div>

            <div className="form-row">
              <label htmlFor="reg-id">Roll / ID Number</label>
              <input
                id="reg-id"
                name="collegeId"
                className="field"
                placeholder="STU-2026-001"
                value={form.collegeId}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="two-col">
            <div className="form-row">
              <label htmlFor="reg-phone">Phone (optional)</label>
              <input
                id="reg-phone"
                name="phone"
                className="field"
                value={form.phone}
                onChange={handleChange}
              />
            </div>

            <div className="form-row">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                name="password"
                type="password"
                minLength={6}
                className="field"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-blue" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: 13, color: '#4b5563' }}>
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;

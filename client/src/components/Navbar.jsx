import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <Link to="/" className="brand-title">
            EventEase
          </Link>

          <nav className="nav-menu">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              Browse Events
            </NavLink>

            {user?.role === 'student' && (
              <NavLink
                to="/student"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                My Registrations
              </NavLink>
            )}

            {user?.role === 'organizer' && (
              <NavLink
                to="/organizer"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                Manage Events
              </NavLink>
            )}

            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                Admin Panel
              </NavLink>
            )}

            {user && (
              <NavLink
                to="/notifications"
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}
              </NavLink>
            )}
          </nav>
        </div>

        <div className="topbar-right">
          {user ? (
            <>
              <Link to="/profile" className="topbar-user">
                {user.name}
                <span className="role-label">{user.role}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-dark btn-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-item">
                Login
              </Link>
              <Link to="/register" className="btn btn-blue btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;

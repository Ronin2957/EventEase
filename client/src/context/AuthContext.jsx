import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    const token = localStorage.getItem('eventease_token');
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest('/notifications');
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore background notification error
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('eventease_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      await refreshUnreadCount();
    } catch {
      localStorage.removeItem('eventease_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('eventease_token', data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('eventease_token', data.token);
    setUser(data.user);
    await refreshUnreadCount();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('eventease_token');
    setUser(null);
    setUnreadCount(0);
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        login,
        register,
        logout,
        updateUser,
        refreshUnreadCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

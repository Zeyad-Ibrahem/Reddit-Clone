import { useState } from 'react';
import { AuthContext } from './auth-context';

// 1. Create the Context

// 2. Create the Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  });

  // Initialize token from localStorage if it exists
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  // When the app loads, check if we have user data saved in localStorage

  // The login function saves data to state AND localStorage so it persists on refresh
  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);
  };

  // The logout function clears everything
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

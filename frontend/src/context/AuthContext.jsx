import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

 useEffect(() => {

  const initializeAuth = async () => {

    const token = sessionStorage.getItem("token");

    if (!token) {
      setLoading(false);
      return;
    }

    try {

      const response = await authAPI.getMe();

      const {
        id,
        name,
        email,
        isSuperAdmin,
        superAdmin
      } = response.data;

      const isAdmin =
        isSuperAdmin !== undefined
          ? isSuperAdmin
          : (superAdmin ?? false);

      const currentUser = {
        id,
        name,
        email,
        isSuperAdmin: isAdmin,
      };

      setUser(currentUser);

      sessionStorage.setItem(
        "user",
        JSON.stringify(currentUser)
      );

    } catch (err) {

      sessionStorage.removeItem("token");
      sessionStorage.removeItem("user");

      setUser(null);

    } finally {

      setLoading(false);

    }

  };

  initializeAuth();

}, []);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login(email, password);
      const { id, name, email: userEmail, isSuperAdmin, superAdmin, token } = response.data;
      const isAdmin = isSuperAdmin !== undefined ? isSuperAdmin : (superAdmin !== undefined ? superAdmin : false);
      
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify({ id, name, email: userEmail, isSuperAdmin: isAdmin }));
      setUser({ id, name, email: userEmail, isSuperAdmin: isAdmin });
      return response.data;
    } catch (error) {
      throw error.response?.data?.error || 'Login failed. Please check your credentials.';
    }
  };

  const register = async (name, email, password, isSuperAdmin = false) => {
    try {
      await authAPI.register(name, email, password, isSuperAdmin);
    } catch (error) {
      throw error.response?.data?.error || 'Registration failed. Try again.';
    }
  };

  const googleLogin = async (email, name, isSignUp = false) => {
    try {
      const response = await authAPI.googleLogin(email, name, isSignUp);
      const { id, name: userName, email: userEmail, isSuperAdmin, superAdmin, token } = response.data;
      const isAdmin = isSuperAdmin !== undefined ? isSuperAdmin : (superAdmin !== undefined ? superAdmin : false);
      
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify({ id, name: userName, email: userEmail, isSuperAdmin: isAdmin }));
      setUser({ id, name: userName, email: userEmail, isSuperAdmin: isAdmin });
      return response.data;
    } catch (error) {
      throw error.response?.data?.error || 'Google login failed. Try again.';
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.warn("Failed to clear cookie on backend: ", err);
    }
    sessionStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

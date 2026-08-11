import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('wallet_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [wallet, setWallet] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('wallet_token') || '');
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.data.user);
        setWallet(res.data.data.wallet);
        localStorage.setItem('wallet_user', JSON.stringify(res.data.data.user));
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const { user: userData, wallet: walletData, token: authToken } = res.data.data;
      setToken(authToken);
      setUser(userData);
      setWallet(walletData);
      localStorage.setItem('wallet_token', authToken);
      localStorage.setItem('wallet_user', JSON.stringify(userData));
      return res.data;
    }
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    if (res.data.success) {
      const { user: userData, wallet: walletData, token: authToken } = res.data.data;
      setToken(authToken);
      setUser(userData);
      setWallet(walletData);
      localStorage.setItem('wallet_token', authToken);
      localStorage.setItem('wallet_user', JSON.stringify(userData));
      return res.data;
    }
  };

  const logout = () => {
    setToken('');
    setUser(null);
    setWallet(null);
    localStorage.removeItem('wallet_token');
    localStorage.removeItem('wallet_user');
  };

  const refreshWallet = async () => {
    try {
      const res = await api.get('/wallet');
      if (res.data.success) {
        setWallet(res.data.data);
      }
    } catch (err) {
      console.error('Wallet refresh error:', err);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      wallet,
      token,
      loading,
      login,
      register,
      logout,
      refreshWallet,
      fetchProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

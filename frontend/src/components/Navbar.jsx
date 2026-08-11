import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet, Bell, LogOut, Shield, User, ArrowRightLeft, LayoutDashboard, Check } from 'lucide-react';
import api from '../services/api';

export default function Navbar({ activePage, setActivePage }) {
  const { user, wallet, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.data);
        setUnreadCount(res.data.unreadCount);
      }
    } catch (err) {
      console.error('Notification error:', err);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 15000); // Auto poll notifications every 15s
      return () => clearInterval(interval);
    }
  }, [user]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <nav style={{
      backgroundColor: 'rgba(17, 24, 39, 0.95)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      padding: '0.85rem 1.5rem'
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => setActivePage('dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}
        >
          <div style={{
            background: 'var(--accent-primary)',
            padding: '0.6rem',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Wallet size={24} color="white" />
          </div>
          <div>
            <span style={{ fontSize: '1.25rem', fontWeight: '800', letterSpacing: '-0.02em', color: 'white' }}>
              Pay<span style={{ color: 'var(--accent-primary)' }}>Pulse</span>
            </span>
            <span style={{
              display: 'block',
              fontSize: '0.65rem',
              fontWeight: '700',
              color: 'var(--accent-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.1em'
            }}>Digital Wallet Engine</span>
          </div>
        </div>

        {/* Nav Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            className={`btn ${activePage === 'dashboard' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActivePage('dashboard')}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <LayoutDashboard size={16} /> Dashboard
          </button>

          <button
            className={`btn ${activePage === 'transactions' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActivePage('transactions')}
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <ArrowRightLeft size={16} /> Transactions
          </button>

          {user?.role === 'ADMIN' && (
            <button
              className={`btn ${activePage === 'admin' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActivePage('admin')}
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                backgroundColor: activePage === 'admin' ? '#7C3AED' : 'transparent',
                borderColor: '#7C3AED',
                color: activePage === 'admin' ? 'white' : '#A78BFA'
              }}
            >
              <Shield size={16} /> Admin Portal
            </button>
          )}
        </div>

        {/* User Stats & Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          {/* Balance Pill */}
          {wallet && (
            <div style={{
              background: 'rgba(31, 41, 55, 0.7)',
              border: '1px solid var(--border-color)',
              padding: '0.4rem 1rem',
              borderRadius: 'var(--radius-full)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.85rem'
            }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Balance:</span>
              <span style={{ fontWeight: '800', color: 'var(--accent-success)' }}>
                INR {Number(wallet.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}

          {/* Notifications Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              style={{
                background: 'rgba(31, 41, 55, 0.7)',
                border: '1px solid var(--border-color)',
                padding: '0.55rem',
                borderRadius: '50%',
                color: 'var(--text-primary)',
                position: 'relative',
                display: 'flex'
              }}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: 'var(--accent-danger)',
                  color: 'white',
                  fontSize: '0.65rem',
                  fontWeight: '800',
                  borderRadius: '50%',
                  width: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Drawer */}
            {showNotifications && (
              <div style={{
                position: 'absolute',
                right: 0,
                top: '45px',
                width: '340px',
                maxHeight: '400px',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 100,
                overflowY: 'auto',
                padding: '1rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>Notifications</span>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} style={{ background: 'none', color: 'var(--accent-primary)', fontSize: '0.75rem', fontWeight: '600' }}>
                      Mark all as read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem 0', fontSize: '0.85rem' }}>
                    No notifications yet
                  </div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} style={{
                      padding: '0.75rem',
                      marginBottom: '0.5rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: n.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.1)',
                      borderLeft: n.is_read ? 'none' : '3px solid var(--accent-primary)'
                    }}>
                      <div style={{ fontWeight: '600', fontSize: '0.825rem', color: 'var(--text-primary)' }}>{n.title}</div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{n.message}</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>{new Date(n.created_at).toLocaleString()}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* User Avatar & Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              onClick={() => setActivePage('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(31, 41, 55, 0.7)',
                border: '1px solid var(--border-color)',
                padding: '0.4rem 0.85rem',
                borderRadius: 'var(--radius-full)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem'
              }}
            >
              <User size={16} color="var(--accent-primary)" />
              <span style={{ fontWeight: '600' }}>{user?.name.split(' ')[0]}</span>
            </button>

            <button
              onClick={logout}
              title="Logout"
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: 'var(--accent-danger)',
                padding: '0.55rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

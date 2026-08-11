import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Phone, Wallet, Shield, Key, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function ProfilePage() {
  const { user, wallet } = useAuth();
  const [resetStep, setResetStep] = useState(1); // 1: Email, 2: Token & New Password
  const [email, setEmail] = useState(user?.email || '');
  const [demoToken, setDemoToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.success) {
        setMessage(res.data.message);
        if (res.data.demoResetToken) {
          setDemoToken(res.data.demoResetToken);
        }
        setResetStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        token: demoToken,
        newPassword
      });
      if (res.data.success) {
        setMessage(res.data.message);
        setResetStep(1);
        setNewPassword('');
        setDemoToken('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Account & Security Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
          Manage your personal profile and authentication security
        </p>
      </div>

      {/* User Information Card */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
          <div style={{
            background: 'var(--accent-primary)',
            padding: '1rem',
            borderRadius: '50%',
            color: 'white',
            display: 'flex'
          }}>
            <User size={32} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: '800' }}>{user?.name}</h2>
            <span className="badge" style={{ backgroundColor: 'rgba(99, 102, 241, 0.2)', color: '#818CF8' }}>
              {user?.role} ACCOUNT
            </span>
          </div>
        </div>

        <div className="grid-2" style={{ gap: '1.25rem', fontSize: '0.9rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Email Address</span>
            <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
              <Mail size={16} color="var(--accent-primary)" /> {user?.email}
            </div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Phone Number</span>
            <div style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem' }}>
              <Phone size={16} color="var(--accent-primary)" /> {user?.phone}
            </div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Digital Wallet ID</span>
            <div style={{ fontFamily: 'monospace', fontWeight: '700', color: 'var(--accent-secondary)', marginTop: '0.2rem' }}>
              {wallet?.wallet_number || 'N/A'}
            </div>
          </div>

          <div>
            <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.8rem' }}>Member Since</span>
            <div style={{ fontWeight: '600', marginTop: '0.2rem' }}>
              {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot / Reset Password Card */}
      <div className="glass-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <Key size={20} color="var(--accent-warning)" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Password Reset Service</h3>
        </div>

        {error && (
          <div style={{ color: '#F87171', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}
        {message && (
          <div style={{ color: '#34D399', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle size={16} /> {message}
          </div>
        )}

        {resetStep === 1 ? (
          <form onSubmit={handleRequestToken}>
            <div className="form-group">
              <label>Request Reset Token for Account</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ fontSize: '0.85rem' }}>
              {loading ? 'Issuing Token...' : 'Generate Reset Token'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <div className="form-group">
              <label>Reset Token</label>
              <input
                type="text"
                value={demoToken}
                onChange={(e) => setDemoToken(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setResetStep(1)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-success" disabled={loading}>
                {loading ? 'Resetting...' : 'Confirm Reset Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

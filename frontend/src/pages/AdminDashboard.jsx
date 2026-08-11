import React, { useState, useEffect } from 'react';
import { Users, Wallet, Activity, ShieldAlert, ArrowUpRight, ArrowDownLeft, RotateCcw, Search, FileSpreadsheet, FileText, CheckCircle, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'transactions'
  const [userSearch, setUserSearch] = useState('');
  const [txSearch, setTxSearch] = useState('');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);

  // Reversal Modal
  const [reversingTx, setReversingTx] = useState(null);
  const [reversalReason, setReversalReason] = useState('');
  const [reversalError, setReversalError] = useState('');
  const [reversalSuccess, setReversalSuccess] = useState('');
  const [reversalLoading, setReversalLoading] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, txRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get(`/admin/users?search=${userSearch}`),
        api.get(`/admin/transactions?search=${txSearch}&suspiciousOnly=${suspiciousOnly}`)
      ]);

      if (statsRes.data.success) setStats(statsRes.data.data);
      if (usersRes.data.success) setUsers(usersRes.data.data);
      if (txRes.data.success) setTransactions(txRes.data.data);
    } catch (err) {
      console.error('Admin fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [userSearch, txSearch, suspiciousOnly]);

  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      const res = await api.patch(`/admin/users/${userId}/status`, { is_active: !currentStatus });
      if (res.data.success) {
        fetchAdminData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Status update failed');
    }
  };

  const handleReversalSubmit = async (e) => {
    e.preventDefault();
    setReversalError('');
    setReversalSuccess('');
    setReversalLoading(true);

    try {
      const res = await api.post(`/admin/transactions/${reversingTx.id}/reverse`, {
        reason: reversalReason
      });

      if (res.data.success) {
        setReversalSuccess(res.data.message);
        setTimeout(() => {
          setReversingTx(null);
          setReversalReason('');
          setReversalSuccess('');
          fetchAdminData();
        }, 1500);
      }
    } catch (err) {
      setReversalError(err.response?.data?.message || 'Reversal failed');
    } finally {
      setReversalLoading(false);
    }
  };

  const handleAdminExport = async (format) => {
    try {
      const response = await api.get(`/admin/reports?format=${format}`, {
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: format === 'pdf' ? 'application/pdf' : 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `admin_system_report_${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error(err);
    }
  };

  const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Admin Top Header & Report Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge" style={{ backgroundColor: 'rgba(124, 58, 237, 0.2)', color: '#A78BFA', border: '1px solid rgba(124, 58, 237, 0.4)' }}>
              SYSTEM ADMIN CONTROL PANEL
            </span>
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800', marginTop: '0.2rem' }}>Platform Governance Dashboard</h1>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => handleAdminExport('csv')} className="btn btn-outline" style={{ fontSize: '0.85rem' }}>
            <FileSpreadsheet size={16} color="var(--accent-success)" /> Audit CSV
          </button>
          <button onClick={() => handleAdminExport('pdf')} className="btn btn-primary" style={{ backgroundColor: '#7C3AED', fontSize: '0.85rem' }}>
            <FileText size={16} /> Audit PDF
          </button>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      {stats?.metrics && (
        <div className="grid-4">
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>TOTAL USERS</span>
              <Users size={18} color="var(--accent-primary)" />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.5rem' }}>
              {stats.metrics.totalUsers}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--accent-success)', marginTop: '0.2rem' }}>
              {stats.metrics.activeUsers} Active Accounts
            </div>
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>TRANSACTION VOLUME</span>
              <Activity size={18} color="var(--accent-success)" />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.5rem' }}>
              INR {stats.metrics.totalVolume.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              All System Transfers
            </div>
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>DEPOSITS vs WITHDRAWALS</span>
              <ArrowDownLeft size={18} color="var(--accent-secondary)" />
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: '800', marginTop: '0.5rem', color: 'var(--accent-success)' }}>
              + INR {stats.metrics.totalDeposits.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--accent-danger)', marginTop: '0.1rem' }}>
              - INR {stats.metrics.totalWithdrawals.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>SUSPICIOUS ALERTS</span>
              <ShieldAlert size={18} color="var(--accent-danger)" />
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '0.5rem', color: 'var(--accent-danger)' }}>
              {stats.metrics.suspiciousCount}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
              Txns &gt; ₹50,000 flag
            </div>
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
        {[
          { id: 'overview', label: 'Overview & Charts' },
          { id: 'users', label: `User Management (${users.length})` },
          { id: 'transactions', label: `Transaction Audit (${transactions.length})` }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '0.6rem 1.25rem',
              borderRadius: 'var(--radius-sm)',
              fontWeight: '700',
              fontSize: '0.85rem',
              backgroundColor: activeTab === tab.id ? 'var(--accent-primary)' : 'transparent',
              color: activeTab === tab.id ? 'white' : 'var(--text-secondary)'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview & Volume Breakdown Chart */}
      {activeTab === 'overview' && (
        <div className="grid-2">
          <div className="glass-card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem' }}>Transaction Volume by Type</h3>
            <div style={{ height: '240px', width: '100%' }}>
              {stats?.typeBreakdown ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.typeBreakdown}>
                    <XAxis dataKey="type" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }} />
                    <Bar dataKey="volume">
                      {stats.typeBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </div>

          <div className="glass-card">
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem' }}>Recent Platform Activity</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {stats?.recentTransactions?.slice(0, 5).map(tx => (
                <div key={tx.id} style={{
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  padding: '0.6rem 0.85rem',
                  backgroundColor: 'rgba(31, 41, 55, 0.4)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <div>
                    <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--accent-secondary)' }}>{tx.transaction_ref}</span>
                    <div style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-primary)' }}>
                      {tx.sender_name || 'Deposit'} → {tx.receiver_name || 'Withdrawal'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>INR {Number(tx.amount).toFixed(2)}</div>
                    <span className={`badge badge-${tx.status.toLowerCase()}`}>{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: User Management */}
      {activeTab === 'users' && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>System Registered Users</h3>
            <div style={{ position: 'relative', width: '280px' }}>
              <input
                type="text"
                placeholder="Search user, email, phone, wallet..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ width: '100%', paddingLeft: '2.5rem', padding: '0.45rem 2.5rem' }}
              />
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Contact Info</th>
                  <th>Wallet Number</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{u.name}</div>
                      <span className="badge" style={{ backgroundColor: u.role === 'ADMIN' ? 'rgba(124, 58, 237, 0.2)' : 'rgba(99, 102, 241, 0.2)', color: u.role === 'ADMIN' ? '#A78BFA' : '#818CF8' }}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <div>{u.email}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.phone}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--accent-secondary)' }}>
                      {u.wallet_number}
                    </td>
                    <td style={{ fontWeight: '700', color: 'var(--accent-success)' }}>
                      INR {u.balance.toFixed(2)}
                    </td>
                    <td>
                      <span className={`badge badge-${u.is_active ? 'active' : 'inactive'}`}>
                        {u.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={() => toggleUserStatus(u.id, u.is_active)}
                          className={`btn ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Transactions & Reversal Monitoring */}
      {activeTab === 'transactions' && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Platform Transaction Monitoring</h3>
            
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={suspiciousOnly}
                  onChange={(e) => setSuspiciousOnly(e.target.checked)}
                />
                <span style={{ color: 'var(--accent-danger)', fontWeight: '700' }}>Flagged Suspicious (&gt; ₹50,000)</span>
              </label>

              <div style={{ position: 'relative', width: '250px' }}>
                <input
                  type="text"
                  placeholder="Search ref or email..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  style={{ width: '100%', paddingLeft: '2.5rem', padding: '0.45rem 2.5rem' }}
                />
                <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>
            </div>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Ref ID</th>
                  <th>Type</th>
                  <th>Sender</th>
                  <th>Receiver</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Control Action</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id}>
                    <td style={{ fontFamily: 'monospace', color: 'var(--accent-secondary)', fontWeight: '600' }}>
                      {tx.transaction_ref}
                    </td>
                    <td>
                      <span className={`badge badge-${tx.type.toLowerCase()}`}>{tx.type}</span>
                    </td>
                    <td>{tx.sender_email || 'Deposit'}</td>
                    <td>{tx.receiver_email || 'Withdrawal'}</td>
                    <td style={{ fontWeight: '700', color: tx.amount >= 50000 ? 'var(--accent-danger)' : 'var(--text-primary)' }}>
                      INR {tx.amount.toFixed(2)}
                      {tx.amount >= 50000 && <span style={{ marginLeft: '0.3rem', color: 'var(--accent-danger)' }}>⚠️</span>}
                    </td>
                    <td>
                      <span className={`badge badge-${tx.status.toLowerCase()}`}>{tx.status}</span>
                    </td>
                    <td>
                      {tx.status === 'COMPLETED' && tx.type === 'TRANSFER' && (
                        <button
                          onClick={() => setReversingTx(tx)}
                          className="btn btn-outline"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', color: 'var(--accent-warning)', borderColor: 'var(--accent-warning)' }}
                        >
                          <RotateCcw size={12} /> Reverse Tx
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transaction Reversal Modal */}
      {reversingTx && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '1.25rem' }}>
              Confirm Transaction Reversal
            </h3>
            
            <div style={{ background: 'var(--bg-input)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginBottom: '1rem' }}>
              <div>Ref: <strong>{reversingTx.transaction_ref}</strong></div>
              <div>Amount: <strong style={{ color: 'var(--accent-danger)' }}>INR {reversingTx.amount.toFixed(2)}</strong></div>
              <div>From: {reversingTx.sender_email} → To: {reversingTx.receiver_email}</div>
            </div>

            {reversalError && (
              <div style={{ color: '#F87171', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{reversalError}</div>
            )}
            {reversalSuccess && (
              <div style={{ color: '#34D399', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{reversalSuccess}</div>
            )}

            <form onSubmit={handleReversalSubmit}>
              <div className="form-group">
                <label>Reason for Admin Reversal / Refund</label>
                <textarea
                  rows="3"
                  placeholder="State clear audit reason (e.g. Fraudulent transaction, user error)"
                  value={reversalReason}
                  onChange={(e) => setReversalReason(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setReversingTx(null)} style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={reversalLoading} style={{ flex: 1 }}>
                  {reversalLoading ? 'Reversing...' : 'Execute Reversal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

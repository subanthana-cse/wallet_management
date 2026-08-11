import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Wallet, Send, ArrowDownLeft, ArrowUpRight, Copy, Check, Eye, EyeOff, TrendingUp, RefreshCw, ArrowRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../services/api';
import TransferModal from '../components/TransferModal';
import DepositWithdrawModal from '../components/DepositWithdrawModal';
import TransactionDetailModal from '../components/TransactionDetailModal';

export default function UserDashboard({ onNavigateToTransactions }) {
  const { user, wallet, refreshWallet } = useAuth();
  const [showBalance, setShowBalance] = useState(true);
  const [copied, setCopied] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [depositWithdrawMode, setDepositWithdrawMode] = useState(null); // 'DEPOSIT' | 'WITHDRAW' | null
  const [selectedTxId, setSelectedTxId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      await refreshWallet();
      const res = await api.get('/transactions?limit=6');
      if (res.data.success) {
        setTransactions(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const copyWalletNumber = () => {
    if (wallet?.wallet_number) {
      navigator.clipboard.writeText(wallet.wallet_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Generate chart data based on transactions
  const chartData = transactions.slice().reverse().map(t => ({
    time: new Date(t.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    amount: t.display_type === 'WITHDRAWAL' || t.display_type === 'TRANSFER' ? -t.amount : t.amount
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Top Banner Greeting */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800' }}>
            Hello, {user?.name} 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Welcome back to your wallet financial overview.
          </p>
        </div>

        <button
          onClick={loadData}
          className="btn btn-outline"
          style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {/* Main Stats Grid */}
      <div className="grid-3">
        {/* Wallet Balance Card */}
        <div className="wallet-card" style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span style={{ fontSize: '0.8rem', opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '700' }}>
                Digital Wallet ID
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
                <span style={{ fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: '700', letterSpacing: '0.05em' }}>
                  {wallet?.wallet_number || 'WLT-0000-0000-0000'}
                </span>
                <button
                  onClick={copyWalletNumber}
                  style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '0.3rem', borderRadius: '4px', color: 'white' }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowBalance(!showBalance)}
              style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '0.5rem', borderRadius: '50%', color: 'white' }}
            >
              {showBalance ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div style={{ marginTop: '2rem' }}>
            <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>Available Balance</span>
            <div style={{ fontSize: '2.5rem', fontWeight: '800', marginTop: '0.2rem', letterSpacing: '-0.02em' }}>
              {showBalance ? `INR ${Number(wallet?.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '••••••••'}
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button
              onClick={() => setIsTransferOpen(true)}
              style={{
                background: 'white',
                color: 'var(--accent-primary)',
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
              }}
            >
              <Send size={16} /> Send Money
            </button>

            <button
              onClick={() => setDepositWithdrawMode('DEPOSIT')}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                border: '1px solid rgba(255, 255, 255, 0.3)'
              }}
            >
              <ArrowDownLeft size={16} /> Deposit
            </button>

            <button
              onClick={() => setDepositWithdrawMode('WITHDRAW')}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                color: 'white',
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-sm)',
                fontWeight: '700',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}
            >
              <ArrowUpRight size={16} /> Withdraw
            </button>
          </div>
        </div>

        {/* Cashflow Mini Analytics */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Cashflow Trend</span>
              <TrendingUp size={18} color="var(--accent-success)" />
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: '800', marginTop: '0.5rem' }}>
              Recent Activity
            </div>
          </div>

          <div style={{ height: '140px', width: '100%', marginTop: '1rem' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }} />
                  <Area type="monotone" dataKey="amount" stroke="#6366F1" fillOpacity={1} fill="url(#colorAmount)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: '2rem', fontSize: '0.85rem' }}>
                No recent activity chart
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions Section */}
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Recent Transactions</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.1rem' }}>
              Latest money activity in your account
            </p>
          </div>
          <button
            onClick={() => onNavigateToTransactions()}
            style={{ background: 'none', color: 'var(--accent-primary)', fontSize: '0.85rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
          >
            View All Ledger <ArrowRight size={16} />
          </button>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type</th>
                <th>Party / Description</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No transactions recorded yet. Click "Deposit" or "Send Money" to get started!
                  </td>
                </tr>
              ) : (
                transactions.map(tx => {
                  const isPositive = tx.display_type === 'DEPOSIT' || tx.display_type === 'RECEIVED' || tx.display_type === 'REFUND';
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTxId(tx.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'monospace', fontWeight: '600', color: 'var(--accent-secondary)' }}>
                        {tx.transaction_ref}
                      </td>
                      <td>
                        <span className={`badge badge-${tx.display_type.toLowerCase()}`}>
                          {tx.display_type}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>
                          {tx.display_type === 'TRANSFER' ? `To: ${tx.receiver_name}` : 
                           tx.display_type === 'RECEIVED' ? `From: ${tx.sender_name}` : 
                           tx.description}
                        </div>
                      </td>
                      <td style={{ fontWeight: '700', color: isPositive ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                        {isPositive ? '+' : '-'} INR {Number(tx.amount).toFixed(2)}
                      </td>
                      <td>
                        <span className={`badge badge-${tx.status.toLowerCase()}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(tx.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <TransferModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        onSuccess={loadData}
      />

      <DepositWithdrawModal
        isOpen={depositWithdrawMode !== null}
        mode={depositWithdrawMode}
        onClose={() => setDepositWithdrawMode(null)}
        onSuccess={loadData}
      />

      <TransactionDetailModal
        transactionId={selectedTxId}
        onClose={() => setSelectedTxId(null)}
      />
    </div>
  );
}

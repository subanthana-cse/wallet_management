import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DepositWithdrawModal({ isOpen, mode, onClose, onSuccess }) {
  const { wallet, refreshWallet } = useAuth();
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const isDeposit = mode === 'DEPOSIT';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    if (!isDeposit && wallet && numAmount > Number(wallet.balance)) {
      setError(`Insufficient balance. Available: INR ${Number(wallet.balance).toFixed(2)}.`);
      return;
    }

    setLoading(true);
    try {
      const endpoint = isDeposit ? '/wallet/deposit' : '/wallet/withdraw';
      const res = await api.post(endpoint, {
        amount: numAmount,
        remarks: remarks || (isDeposit ? 'Self Top-up' : 'Bank Cashout')
      });

      if (res.data.success) {
        setSuccessMsg(res.data.message);
        await refreshWallet();
        setTimeout(() => {
          setSuccessMsg('');
          setAmount('');
          setRemarks('');
          onSuccess();
          onClose();
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: isDeposit ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              padding: '0.5rem',
              borderRadius: 'var(--radius-sm)'
            }}>
              {isDeposit ? (
                <ArrowDownLeft size={20} color="var(--accent-success)" />
              ) : (
                <ArrowUpRight size={20} color="var(--accent-danger)" />
              )}
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>
              {isDeposit ? 'Add Money to Wallet' : 'Withdraw Funds'}
            </h3>
          </div>
          <button onClick={onClose} style={{ background: 'none', color: 'var(--text-muted)' }}><X size={20} /></button>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#F87171',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {successMsg && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#34D399',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <CheckCircle2 size={16} /> {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Amount (INR)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            {wallet && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                Current Wallet Balance: INR {Number(wallet.balance).toFixed(2)}
              </span>
            )}
          </div>

          <div className="form-group">
            <label>Description / Payment Source</label>
            <input
              type="text"
              placeholder={isDeposit ? "e.g. NetBanking, UPI, Card" : "e.g. Savings Bank Account withdrawal"}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>
              Cancel
            </button>
            <button
              type="submit"
              className={`btn ${isDeposit ? 'btn-success' : 'btn-danger'}`}
              disabled={loading}
              style={{ flex: 1 }}
            >
              {loading ? 'Processing...' : (isDeposit ? 'Confirm Deposit' : 'Confirm Withdrawal')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

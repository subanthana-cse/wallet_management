import React, { useState, useEffect } from 'react';
import { X, ArrowRightLeft, ShieldCheck, Clock, FileText } from 'lucide-react';
import api from '../services/api';

export default function TransactionDetailModal({ transactionId, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (transactionId) {
      api.get(`/transactions/${transactionId}`)
        .then(res => {
          if (res.data.success) {
            setDetails(res.data.data);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [transactionId]);

  if (!transactionId) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '550px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.2)', padding: '0.5rem', borderRadius: 'var(--radius-sm)' }}>
              <ArrowRightLeft size={20} color="var(--accent-primary)" />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>Transaction Audit Record</h3>
          </div>
          <button onClick={onClose} style={{ background: 'none', color: 'var(--text-muted)' }}><X size={20} /></button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading transaction details...</div>
        ) : details ? (
          <div>
            <div style={{
              background: 'rgba(31, 41, 55, 0.6)',
              padding: '1.25rem',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '1.25rem',
              textAlign: 'center',
              border: '1px solid var(--border-color)'
            }}>
              <span className={`badge badge-${details.status.toLowerCase()}`} style={{ marginBottom: '0.5rem' }}>
                {details.status}
              </span>
              <div style={{ fontSize: '1.8rem', fontWeight: '800', margin: '0.25rem 0', color: 'var(--text-primary)' }}>
                INR {details.amount.toFixed(2)}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Ref: <strong style={{ color: 'var(--accent-secondary)' }}>{details.transaction_ref}</strong>
              </div>
            </div>

            <div className="grid-2" style={{ fontSize: '0.85rem', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>Type</span>
                <strong style={{ color: 'var(--text-primary)' }}>{details.type}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>Timestamp</span>
                <strong style={{ color: 'var(--text-primary)' }}>{new Date(details.created_at).toLocaleString()}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>Sender</span>
                <strong style={{ color: 'var(--text-primary)' }}>{details.sender_name || 'System Deposit'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', display: 'block' }}>Receiver</span>
                <strong style={{ color: 'var(--text-primary)' }}>{details.receiver_name || 'System Withdrawal'}</strong>
              </div>
            </div>

            {details.description && (
              <div style={{ marginBottom: '1.25rem', background: 'var(--bg-input)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                <span style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Remarks / Description</span>
                {details.description}
              </div>
            )}

            {/* Audit Log Timeline */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '700', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={16} color="var(--accent-success)" /> Audit Trail Logs
              </h4>
              {details.audit_logs && details.audit_logs.length > 0 ? (
                details.audit_logs.map(log => (
                  <div key={log.id} style={{
                    fontSize: '0.775rem',
                    padding: '0.5rem 0.75rem',
                    backgroundColor: 'rgba(31, 41, 55, 0.4)',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '0.4rem',
                    borderLeft: '2px solid var(--accent-primary)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600', color: 'var(--text-primary)' }}>
                      <span>{log.action}</span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}>{new Date(log.created_at).toLocaleTimeString()}</span>
                    </div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '0.2rem' }}>{log.details}</div>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No audit logs recorded for this transaction.</div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

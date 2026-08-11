import React, { useState, useEffect } from 'react';
import { Search, Download, Filter, FileSpreadsheet, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import TransactionDetailModal from '../components/TransactionDetailModal';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [type, setType] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const [selectedTxId, setSelectedTxId] = useState(null);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search,
        type,
        status,
        page,
        limit: 15
      });
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const res = await api.get(`/transactions?${params.toString()}`);
      if (res.data.success) {
        setTransactions(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search, type, status, startDate, endDate, page]);

  const handleExport = async (format) => {
    try {
      const params = new URLSearchParams({ format, type, status });
      const response = await api.get(`/transactions/export?${params.toString()}`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'text/csv'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transaction_ledger_${Date.now()}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Export Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Transaction History</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Complete audit statement and search controls
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => handleExport('csv')}
            className="btn btn-outline"
            style={{ fontSize: '0.85rem' }}
          >
            <FileSpreadsheet size={16} color="var(--accent-success)" /> Export CSV
          </button>

          <button
            onClick={() => handleExport('pdf')}
            className="btn btn-primary"
            style={{ fontSize: '0.85rem' }}
          >
            <FileText size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Top Row: Search & Type Pills */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
              <input
                type="text"
                placeholder="Search reference, recipient name, description..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                style={{ width: '100%', paddingLeft: '2.5rem' }}
              />
              <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
            </div>

            {/* Type Pills */}
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {['ALL', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'RECEIVED', 'REFUND'].map(t => (
                <button
                  key={t}
                  onClick={() => { setType(t); setPage(1); }}
                  style={{
                    padding: '0.5rem 0.85rem',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    backgroundColor: type === t ? 'var(--accent-primary)' : 'rgba(31, 41, 55, 0.7)',
                    color: type === t ? 'white' : 'var(--text-secondary)',
                    border: '1px solid ' + (type === t ? 'var(--accent-primary)' : 'var(--border-color)')
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Row: Status Filter & Date Range */}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Filter size={16} color="var(--text-muted)" />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Status:</span>
              <select
                value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}
              >
                <option value="ALL">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.85rem' }}
              />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '600' }}>To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.85rem' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table & Pagination */}
      <div className="glass-card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Reference ID</th>
                <th>Type</th>
                <th>Party / Remarks</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Fetching records...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No matching transactions found. Try adjusting your filters.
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
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.25rem', padding: '0 0.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Showing page <strong>{page}</strong> of <strong>{pagination.totalPages || 1}</strong> ({pagination.total} total records)
          </span>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn btn-outline"
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              <ChevronLeft size={16} /> Prev
            </button>
            <button
              className="btn btn-outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage(p => p + 1)}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <TransactionDetailModal
        transactionId={selectedTxId}
        onClose={() => setSelectedTxId(null)}
      />
    </div>
  );
}

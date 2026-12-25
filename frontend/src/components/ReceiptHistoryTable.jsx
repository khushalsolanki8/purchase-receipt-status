import React from 'react';
import { History } from 'lucide-react';

const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ReceiptHistoryTable = ({ receipts }) => {
  return (
    <section className="card history-card" aria-label="Receipt History">
      <div className="card-header">
        <div>
          <span className="eyebrow">Audit Log</span>
          <h3 className="card-title">Receipt History</h3>
        </div>
        <History size={22} className="header-icon" />
      </div>

      {receipts.length === 0 ? (
        <p className="empty-state">No receipts recorded yet.</p>
      ) : (
        <div className="table-wrapper">
          <table className="history-table">
            <thead>
              <tr>
                <th>Receipt ID</th>
                <th>Quantity Received</th>
                <th>Date and Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => (
                <tr key={receipt.receiptId}>
                  <td className="mono-cell">{receipt.receiptId}</td>
                  <td>{receipt.quantity} Boxes</td>
                  <td>{formatDateTime(receipt.createdAt)}</td>
                  <td>
                    <span className="table-badge">{receipt.status || 'RECORDED'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ReceiptHistoryTable;

import React, { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import OrderSummaryCard from '../components/OrderSummaryCard';
import RecordReceiptForm from '../components/RecordReceiptForm';
import ReceiptHistoryTable from '../components/ReceiptHistoryTable';
import {
  fetchPurchaseOrder,
  fetchReceiptHistory,
  recordPurchaseReceipt,
} from '../services/api';

const ORDER_NUMBER = 'PO-01';

const DashboardPage = () => {
  const [order, setOrder] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orderRes, historyRes] = await Promise.all([
        fetchPurchaseOrder(ORDER_NUMBER),
        fetchReceiptHistory(ORDER_NUMBER),
      ]);
      setOrder(orderRes.data);
      setReceipts(historyRes.data || []);
    } catch (err) {
      const message =
        err.response?.data?.message || 'Failed to load purchase order data. Please ensure the backend server is running.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRecordReceipt = async (payload) => {
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await recordPurchaseReceipt(ORDER_NUMBER, payload);
      setOrder(res.data);
      setSuccessMsg(res.message || 'Receipt recorded successfully');
      const historyRes = await fetchReceiptHistory(ORDER_NUMBER);
      setReceipts(historyRes.data || []);
      return true;
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to record receipt.';
      setError(message);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const nextReceiptNumber = receipts.length + 1;
  const nextReceiptId = `REC-${String(nextReceiptNumber).padStart(3, '0')}`;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <div className="brand-icon">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <h1>Purchase Receipt Status</h1>
              <p>Procurement &amp; Receiving Dashboard</p>
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={loadDashboardData}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="banner banner-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="banner banner-success" role="status">
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        {loading && !order ? (
          <div className="loading-state">
            <RefreshCw size={28} className="spin" />
            <p>Loading purchase order details...</p>
          </div>
        ) : (
          <div className="dashboard-grid">
            <div className="left-column">
              <OrderSummaryCard order={order} />
              <ReceiptHistoryTable receipts={receipts} />
            </div>
            <div className="right-column">
              <RecordReceiptForm
                order={order}
                nextReceiptId={nextReceiptId}
                onSubmit={handleRecordReceipt}
                submitting={submitting}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DashboardPage;

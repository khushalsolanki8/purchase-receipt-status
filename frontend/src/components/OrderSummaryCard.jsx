import React from 'react';
import { Package, CheckCircle2, Clock, TrendingUp } from 'lucide-react';

const STATUS_LABELS = {
  PENDING: 'PENDING',
  PARTIALLY_RECEIVED: 'PARTIALLY RECEIVED',
  FULLY_RECEIVED: 'FULLY RECEIVED',
};

const OrderSummaryCard = ({ order }) => {
  if (!order) return null;

  const progress = order.ordered > 0 ? Math.round((order.received / order.ordered) * 100) : 0;
  const isFullyReceived = order.status === 'FULLY_RECEIVED';

  return (
    <section className="card summary-card" aria-label="Purchase Order Summary">
      <div className="card-header">
        <div>
          <span className="eyebrow">Purchase Order</span>
          <h2 className="po-title">{order.orderId}</h2>
        </div>
        <span className={`status-badge ${isFullyReceived ? 'status-complete' : 'status-partial'}`}>
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>

      <div className="metrics-grid">
        <div className="metric-box">
          <div className="metric-icon navy">
            <Package size={20} />
          </div>
          <div>
            <span className="metric-label">Ordered Quantity</span>
            <p className="metric-value">{order.ordered} Boxes</p>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-icon teal">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span className="metric-label">Received Quantity</span>
            <p className="metric-value">{order.received} Boxes</p>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-icon amber">
            <Clock size={20} />
          </div>
          <div>
            <span className="metric-label">Pending Quantity</span>
            <p className="metric-value">{order.pending} Boxes</p>
          </div>
        </div>

        <div className="metric-box">
          <div className="metric-icon slate">
            <TrendingUp size={20} />
          </div>
          <div>
            <span className="metric-label">Receipt Progress</span>
            <p className="metric-value">{progress}%</p>
          </div>
        </div>
      </div>

      <div className="progress-section">
        <div className="progress-header">
          <span>Fulfillment Progress</span>
          <span>{progress}%</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </section>
  );
};

export default OrderSummaryCard;

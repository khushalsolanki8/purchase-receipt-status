import React, { useState, useEffect } from 'react';
import { ClipboardPlus, AlertCircle, Lock } from 'lucide-react';

const RecordReceiptForm = ({ order, nextReceiptId, onSubmit, submitting }) => {
  const [receiptId, setReceiptId] = useState(nextReceiptId);
  const [quantity, setQuantity] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setReceiptId(nextReceiptId);
  }, [nextReceiptId]);

  const isFullyReceived = order?.status === 'FULLY_RECEIVED' || order?.pending === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (!receiptId.trim()) {
      setValidationError('Receipt ID is required.');
      return;
    }

    const parsedQty = Number(quantity);
    if (!quantity || Number.isNaN(parsedQty) || !Number.isInteger(parsedQty) || parsedQty <= 0) {
      setValidationError('Quantity must be a positive integer.');
      return;
    }

    if (parsedQty > order.pending) {
      setValidationError('Cannot receive more than the remaining quantity.');
      return;
    }

    const success = await onSubmit({
      receiptId: receiptId.trim(),
      quantity: parsedQty,
    });

    if (success) {
      setQuantity('');
    }
  };

  return (
    <section className="card form-card" aria-label="Record Purchase Receipt">
      <div className="card-header">
        <div>
          <span className="eyebrow">New Entry</span>
          <h3 className="card-title">Record Receipt</h3>
        </div>
        <ClipboardPlus size={22} className="header-icon" />
      </div>

      {isFullyReceived ? (
        <div className="fully-received-notice">
          <Lock size={18} />
          <span>This purchase order is fully received. Further receipt submissions are disabled.</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="receipt-form" noValidate>
          <div className="form-group">
            <label htmlFor="po-id">Purchase Order ID</label>
            <input id="po-id" type="text" value={order?.orderId || ''} disabled className="input-readonly" />
          </div>

          <div className="form-group">
            <label htmlFor="receipt-id">Receipt ID</label>
            <input
              id="receipt-id"
              type="text"
              value={receiptId}
              onChange={(e) => setReceiptId(e.target.value)}
              placeholder="e.g. REC-002"
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="quantity">Quantity</label>
            <div className="input-with-unit">
              <input
                id="quantity"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  if (validationError) setValidationError('');
                }}
                placeholder={`Max ${order?.pending ?? 0}`}
                disabled={submitting}
              />
              <span className="unit-tag">Boxes</span>
            </div>
          </div>

          {validationError && (
            <div className="inline-error" role="alert">
              <AlertCircle size={16} />
              <span>{validationError}</span>
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Recording...' : 'Record Receipt'}
          </button>
        </form>
      )}
    </section>
  );
};

export default RecordReceiptForm;

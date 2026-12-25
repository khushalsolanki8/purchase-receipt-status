const pool = require('../config/db');

/**
 * Formats a purchase order database row into the API response shape.
 */
const formatOrderResponse = (order) => {
  const ordered = Number(order.ordered_quantity);
  const received = Number(order.received_quantity);
  const pending = ordered - received;
  const progress = ordered > 0 ? Math.round((received / ordered) * 100) : 0;

  return {
    orderId: order.order_number,
    ordered,
    received,
    pending,
    progress,
    status: order.status,
    updatedAt: order.updated_at,
  };
};

/**
 * GET /api/purchase-orders/:orderNumber
 */
const getPurchaseOrder = async (req, res, next) => {
  try {
    const { orderNumber } = req.params;
    const [rows] = await pool.query(
      'SELECT id, order_number, ordered_quantity, received_quantity, status, updated_at FROM purchase_orders WHERE order_number = ?',
      [orderNumber]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Purchase order ${orderNumber} not found.`,
      });
    }

    return res.status(200).json({
      success: true,
      data: formatOrderResponse(rows[0]),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/purchase-orders/:orderNumber/receipts
 */
const recordReceipt = async (req, res, next) => {
  const { orderNumber } = req.params;
  const { receiptId, quantity } = req.body;

  if (!receiptId || typeof receiptId !== 'string' || !receiptId.trim()) {
    return res.status(400).json({
      success: false,
      message: 'A valid receiptId is required.',
    });
  }

  if (
    typeof quantity !== 'number' ||
    !Number.isFinite(quantity) ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'Quantity must be a positive integer.',
    });
  }

  const trimmedReceiptId = receiptId.trim();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Lock the purchase order row to prevent concurrent over-receipt
    const [orderRows] = await connection.query(
      'SELECT id, order_number, ordered_quantity, received_quantity, status FROM purchase_orders WHERE order_number = ? FOR UPDATE',
      [orderNumber]
    );

    if (orderRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: `Purchase order ${orderNumber} not found.`,
      });
    }

    const order = orderRows[0];
    const ordered = Number(order.ordered_quantity);
    const received = Number(order.received_quantity);
    const pending = ordered - received;

    // Check for duplicate receipt ID
    const [existingReceipts] = await connection.query(
      'SELECT id FROM purchase_receipts WHERE receipt_id = ?',
      [trimmedReceiptId]
    );

    if (existingReceipts.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Receipt ID ${trimmedReceiptId} already exists.`,
      });
    }

    // Prevent over-receipt
    if (quantity > pending) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Cannot receive more than the remaining quantity.',
      });
    }

    const newReceived = received + quantity;
    const newPending = ordered - newReceived;
    const newStatus = newPending === 0 ? 'FULLY_RECEIVED' : 'PARTIALLY_RECEIVED';

    await connection.query(
      'INSERT INTO purchase_receipts (receipt_id, purchase_order_id, quantity) VALUES (?, ?, ?)',
      [trimmedReceiptId, order.id, quantity]
    );

    await connection.query(
      'UPDATE purchase_orders SET received_quantity = ?, status = ? WHERE id = ?',
      [newReceived, newStatus, order.id]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Receipt recorded successfully',
      data: {
        orderId: order.order_number,
        ordered,
        received: newReceived,
        pending: newPending,
        status: newStatus,
      },
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: `Receipt ID ${trimmedReceiptId} already exists.`,
      });
    }
    return next(error);
  } finally {
    connection.release();
  }
};

/**
 * GET /api/purchase-orders/:orderNumber/receipts
 */
const getReceiptHistory = async (req, res, next) => {
  try {
    const { orderNumber } = req.params;

    const [orderRows] = await pool.query(
      'SELECT id, order_number FROM purchase_orders WHERE order_number = ?',
      [orderNumber]
    );

    if (orderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Purchase order ${orderNumber} not found.`,
      });
    }

    const [receipts] = await pool.query(
      'SELECT id, receipt_id AS receiptId, quantity, created_at AS createdAt FROM purchase_receipts WHERE purchase_order_id = ? ORDER BY created_at DESC, id DESC',
      [orderRows[0].id]
    );

    const formattedReceipts = receipts.map((r) => ({
      id: r.id,
      receiptId: r.receiptId,
      quantity: Number(r.quantity),
      createdAt: r.createdAt,
      status: 'RECORDED',
    }));

    return res.status(200).json({
      success: true,
      data: formattedReceipts,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getPurchaseOrder,
  recordReceipt,
  getReceiptHistory,
};

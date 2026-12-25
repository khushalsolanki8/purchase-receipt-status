const request = require('supertest');

// In-memory transactional mock for mysql2/promise pool
const mockState = {
  orders: [],
  receipts: [],
  lockQueue: Promise.resolve(),
};

const resetMockDb = () => {
  mockState.orders = [
    {
      id: 1,
      order_number: 'PO-01',
      ordered_quantity: 10,
      received_quantity: 4,
      status: 'PARTIALLY_RECEIVED',
      updated_at: new Date().toISOString(),
    },
  ];
  mockState.receipts = [
    {
      id: 1,
      receipt_id: 'REC-001',
      purchase_order_id: 1,
      quantity: 4,
      created_at: new Date().toISOString(),
    },
  ];
};

jest.mock('../config/db', () => {
  const executeQuery = async (sql, params = []) => {
    const normalized = sql.trim().toUpperCase();

    if (normalized.startsWith('SELECT') && normalized.includes('FROM PURCHASE_ORDERS')) {
      const orderNumber = params[0];
      const found = mockState.orders.filter((o) => o.order_number === orderNumber);
      return [found.map((o) => ({ ...o }))];
    }

    if (normalized.startsWith('SELECT') && normalized.includes('FROM PURCHASE_RECEIPTS')) {
      if (normalized.includes('WHERE RECEIPT_ID = ?')) {
        const receiptId = params[0];
        const found = mockState.receipts.filter((r) => r.receipt_id === receiptId);
        return [found.map((r) => ({ ...r }))];
      }
      if (normalized.includes('WHERE PURCHASE_ORDER_ID = ?')) {
        const poId = params[0];
        const found = mockState.receipts
          .filter((r) => r.purchase_order_id === poId)
          .map((r) => ({
            id: r.id,
            receiptId: r.receipt_id,
            quantity: r.quantity,
            createdAt: r.created_at,
          }))
          .reverse();
        return [found];
      }
    }

    if (normalized.startsWith('INSERT INTO PURCHASE_RECEIPTS')) {
      const [receiptId, poId, quantity] = params;
      if (mockState.receipts.some((r) => r.receipt_id === receiptId)) {
        const err = new Error('Duplicate entry');
        err.code = 'ER_DUP_ENTRY';
        throw err;
      }
      mockState.receipts.push({
        id: mockState.receipts.length + 1,
        receipt_id: receiptId,
        purchase_order_id: poId,
        quantity,
        created_at: new Date().toISOString(),
      });
      return [{ insertId: mockState.receipts.length }];
    }

    if (normalized.startsWith('UPDATE PURCHASE_ORDERS')) {
      const [receivedQty, status, id] = params;
      const order = mockState.orders.find((o) => o.id === id);
      if (order) {
        order.received_quantity = receivedQty;
        order.status = status;
        order.updated_at = new Date().toISOString();
      }
      return [{ affectedRows: 1 }];
    }

    return [[]];
  };

  return {
    query: jest.fn((sql, params) => executeQuery(sql, params)),
    getConnection: jest.fn(async () => {
      let releaseLock;
      const previousLock = mockState.lockQueue;
      mockState.lockQueue = new Promise((resolve) => {
        releaseLock = resolve;
      });

      return {
        beginTransaction: jest.fn(async () => {
          await previousLock;
        }),
        query: jest.fn((sql, params) => executeQuery(sql, params)),
        commit: jest.fn(async () => {}),
        rollback: jest.fn(async () => {}),
        release: jest.fn(() => {
          if (releaseLock) releaseLock();
        }),
      };
    }),
  };
});

const app = require('../server');

describe('Purchase Order & Receipt API', () => {
  beforeEach(() => {
    resetMockDb();
  });

  test('1. Successful partial receipt of 3 boxes', async () => {
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: 3 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Receipt recorded successfully');
    expect(res.body.data).toEqual({
      orderId: 'PO-01',
      ordered: 10,
      received: 7,
      pending: 3,
      status: 'PARTIALLY_RECEIVED',
    });
  });

  test('2. Rejection of over-receipt of 5 boxes when only 3 remain', async () => {
    // First receive 3 boxes so 7 received, 3 pending
    await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: 3 });

    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-003', quantity: 5 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Cannot receive more than the remaining quantity.');

    // Verify quantities remained unchanged
    const orderRes = await request(app).get('/api/purchase-orders/PO-01');
    expect(orderRes.body.data.received).toBe(7);
    expect(orderRes.body.data.pending).toBe(3);
  });

  test('3. Rejection of zero quantity', async () => {
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: 0 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Quantity must be a positive integer.');
  });

  test('4. Rejection of negative quantity', async () => {
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: -2 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Quantity must be a positive integer.');
  });

  test('5. Rejection of decimal quantity', async () => {
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: 2.5 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Quantity must be a positive integer.');
  });

  test('6. Successful final receipt', async () => {
    // Receive 3 boxes -> 7 received, 3 pending
    await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-002', quantity: 3 });

    // Receive remaining 3 boxes -> 10 received, 0 pending
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-003', quantity: 3 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      orderId: 'PO-01',
      ordered: 10,
      received: 10,
      pending: 0,
      status: 'FULLY_RECEIVED',
    });
  });

  test('7. Prevention of duplicate receipt submissions', async () => {
    const res = await request(app)
      .post('/api/purchase-orders/PO-01/receipts')
      .send({ receiptId: 'REC-001', quantity: 2 });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('already exists');
  });

  test('8. Prevention of concurrent over-receipt', async () => {
    // 6 boxes pending; two concurrent requests for 4 boxes each should only allow one
    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/purchase-orders/PO-01/receipts')
        .send({ receiptId: 'REC-CONC-1', quantity: 4 }),
      request(app)
        .post('/api/purchase-orders/PO-01/receipts')
        .send({ receiptId: 'REC-CONC-2', quantity: 4 }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const orderRes = await request(app).get('/api/purchase-orders/PO-01');
    expect(orderRes.body.data.received).toBe(8);
    expect(orderRes.body.data.pending).toBe(2);
  });
});

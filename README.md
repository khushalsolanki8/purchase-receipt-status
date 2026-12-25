# Purchase Receipt Status – eSheet Assessment

A full-stack Purchase Order (PO) receiving and status tracking application built for the eSheet (DevQuant) candidate assessment. It enables procurement teams to monitor ordered, received, and pending quantities and record new purchase receipts with strict over-receipt prevention.

## Features

- **Procurement Dashboard**: Displays Purchase Order ID, Ordered Quantity, Received Quantity, Pending Quantity, Receipt Progress (%), and Order Status (`PARTIALLY_RECEIVED` / `FULLY_RECEIVED`).
- **Record Receipt Form**: Validates positive integer quantities, prevents over-receipt, and disables submissions once the order is fully received.
- **Receipt History**: Displays all recorded receipts with Receipt ID, Quantity Received, Date & Time, and Status, updating immediately after each submission.
- **Transactional Backend**: Uses MySQL transactions with `SELECT ... FOR UPDATE` row locking to prevent concurrent over-receipt and duplicate receipt IDs.
- **Automated Test Suite**: Jest + Supertest tests covering partial receipts, over-receipts, invalid quantities (zero, negative, decimal), final receipts, duplicate receipt IDs, and concurrent requests.

## Technology Stack

- **Frontend**: React.js (Vite), JavaScript (ES6+), CSS3, Axios, Lucide React
- **Backend**: Node.js, Express.js, REST APIs, `mysql2`
- **Database**: MySQL
- **Testing**: Jest, Supertest

## Project Structure

```
purchase-receipt-status/
  frontend/
    src/
      components/
        OrderSummaryCard.jsx
        ReceiptHistoryTable.jsx
        RecordReceiptForm.jsx
      pages/
        DashboardPage.jsx
      services/
        api.js
      styles/
        dashboard.css
      App.jsx
      main.jsx
  backend/
    config/
      db.js
    controllers/
      purchaseOrderController.js
    middleware/
      errorHandler.js
    routes/
      purchaseOrderRoutes.js
    tests/
      purchaseOrder.test.js
    .env.example
    package.json
    server.js
  database/
    schema.sql
  .gitignore
  README.md
```

## Installation & Setup

### 1. MySQL Database Setup

Run the SQL script in `database/schema.sql` against your MySQL instance:

```bash
mysql -u root -p < database/schema.sql
```

This creates the `purchase_receipt_db` database, the `purchase_orders` and `purchase_receipts` tables, and seeds `PO-01` (Ordered: `10`, Received: `4`, Status: `PARTIALLY_RECEIVED`) along with `REC-001`.

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MySQL credentials:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=purchase_receipt_db
```

Start the backend server:

```bash
npm run dev
# or
npm start
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## API Documentation

### `GET /api/purchase-orders/:orderNumber`
Fetches purchase order details (e.g., `/api/purchase-orders/PO-01`).

### `POST /api/purchase-orders/:orderNumber/receipts`
Records a new receipt.

**Request Body:**
```json
{
  "receiptId": "REC-002",
  "quantity": 3
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Receipt recorded successfully",
  "data": {
    "orderId": "PO-01",
    "ordered": 10,
    "received": 7,
    "pending": 3,
    "status": "PARTIALLY_RECEIVED"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid quantity (zero, negative, decimal) or over-receipt (`"Cannot receive more than the remaining quantity."`).
- `409 Conflict`: Duplicate `receiptId`.
- `404 Not Found`: Purchase order not found.

### `GET /api/purchase-orders/:orderNumber/receipts`
Fetches the receipt history for the specified purchase order.

## Business Logic

- `Pending = Ordered - Received`
- Initial state for `PO-01`: Ordered = `10`, Received = `4`, Pending = `6`, Progress = `40%`, Status = `PARTIALLY_RECEIVED`.
- When `Pending === 0`, status transitions to `FULLY_RECEIVED` and further receipt submissions are disabled.

## Running Tests

```bash
cd backend
npm test
```

### Test Cases Covered
1. Successful partial receipt of 3 boxes.
2. Rejection of over-receipt of 5 boxes when only 3 remain.
3. Rejection of zero quantity.
4. Rejection of negative quantity.
5. Rejection of decimal quantity.
6. Successful final receipt.
7. Prevention of duplicate receipt submissions.
8. Prevention of concurrent over-receipt.

## Assumptions & Limitations

- Single-order focus (`PO-01`) as specified in the assessment requirements.
- No authentication/authorization layer is included.
- Receipt IDs are unique strings provided by the client (auto-incremented in the UI as `REC-002`, `REC-003`, etc.).

## Future Improvements

- Support multiple purchase orders with search and pagination.
- Add user authentication and role-based access control.
- Add unit/integration tests for the React frontend using Vitest and React Testing Library.

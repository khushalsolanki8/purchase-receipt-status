-- Purchase Receipt Status - MySQL Database Schema & Seed Data
CREATE DATABASE IF NOT EXISTS purchase_receipt_db;
USE purchase_receipt_db;

-- Table 1: purchase_orders
CREATE TABLE IF NOT EXISTS purchase_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(50) NOT NULL UNIQUE,
  ordered_quantity INT NOT NULL CHECK (ordered_quantity > 0),
  received_quantity INT NOT NULL DEFAULT 0 CHECK (received_quantity >= 0),
  status ENUM('PENDING', 'PARTIALLY_RECEIVED', 'FULLY_RECEIVED') NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_received_not_exceed_ordered CHECK (received_quantity <= ordered_quantity)
);

-- Table 2: purchase_receipts
CREATE TABLE IF NOT EXISTS purchase_receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receipt_id VARCHAR(50) NOT NULL UNIQUE,
  purchase_order_id INT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_purchase_order
    FOREIGN KEY (purchase_order_id)
    REFERENCES purchase_orders(id)
    ON DELETE CASCADE
);

-- Seed initial mock purchase order: PO-01 (Ordered: 10, Received: 4, Pending: 6)
INSERT INTO purchase_orders (order_number, ordered_quantity, received_quantity, status)
VALUES ('PO-01', 10, 4, 'PARTIALLY_RECEIVED')
ON DUPLICATE KEY UPDATE
  ordered_quantity = VALUES(ordered_quantity),
  received_quantity = VALUES(received_quantity),
  status = VALUES(status);

-- Seed initial receipt record matching the initial 4 boxes received
INSERT INTO purchase_receipts (receipt_id, purchase_order_id, quantity)
SELECT 'REC-001', id, 4
FROM purchase_orders
WHERE order_number = 'PO-01'
ON DUPLICATE KEY UPDATE
  quantity = VALUES(quantity);

const express = require('express');
const {
  getPurchaseOrder,
  recordReceipt,
  getReceiptHistory,
} = require('../controllers/purchaseOrderController');

const router = express.Router();

router.get('/:orderNumber', getPurchaseOrder);
router.post('/:orderNumber/receipts', recordReceipt);
router.get('/:orderNumber/receipts', getReceiptHistory);

module.exports = router;

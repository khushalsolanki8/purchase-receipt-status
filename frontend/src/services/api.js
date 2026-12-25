import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchPurchaseOrder = async (orderNumber) => {
  const response = await api.get(`/purchase-orders/${orderNumber}`);
  return response.data;
};

export const fetchReceiptHistory = async (orderNumber) => {
  const response = await api.get(`/purchase-orders/${orderNumber}/receipts`);
  return response.data;
};

export const recordPurchaseReceipt = async (orderNumber, payload) => {
  const response = await api.post(`/purchase-orders/${orderNumber}/receipts`, payload);
  return response.data;
};

export default api;

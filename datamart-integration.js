const axios = require('axios');

const API_BASE_URL = 'https://api.datamartgh.shop/api';

function getHeaders() {
  const apiKey = process.env.DATAMART_API_KEY;
  if (!apiKey) {
    throw new Error('DATAMART_API_KEY is not configured');
  }

  return {
    'X-API-Key': apiKey,
    'Content-Type': 'application/json'
  };
}

function mapNetworkToDataMart(network) {
  const normalized = String(network || '').trim().toLowerCase();
  const networkMap = {
    mtn: 'YELLO',
    telecel: 'TELECEL',
    tc: 'TELECEL',
    vodafone: 'TELECEL',
    at: 'AT_PREMIUM',
    airteltigo: 'AT_PREMIUM'
  };

  return networkMap[normalized] || null;
}

async function purchaseViaDataMart({ phoneNumber, network, capacity, idempotencyKey }) {
  if (!phoneNumber || !network || !capacity || !idempotencyKey) {
    throw new Error('phoneNumber, network, capacity, and idempotencyKey are required');
  }

  const response = await axios.post(
    `${API_BASE_URL}/purchase`,
    { phoneNumber, network, capacity: String(capacity), gateway: 'wallet' },
    {
      headers: {
        ...getHeaders(),
        'X-Idempotency-Key': idempotencyKey
      },
      timeout: 30000
    }
  );

  return response.data;
}

async function verifyDataMartNumber(phoneNumber) {
  if (!phoneNumber) {
    throw new Error('phoneNumber is required');
  }

  const response = await axios.post(
    `${API_BASE_URL}/developer/verify-number`,
    { phoneNumber },
    { headers: getHeaders(), timeout: 15000 }
  );

  return response.data;
}

async function checkDataMartOrderStatus(reference) {
  if (!reference) {
    throw new Error('Order reference is required');
  }

  const response = await axios.get(
    `${API_BASE_URL}/order-status/${encodeURIComponent(reference)}`,
    { headers: getHeaders(), timeout: 15000 }
  );

  return response.data;
}

function normalizeDataMartStatus(status) {
  const normalized = String(status || '').trim().toLowerCase();
  const validStatuses = new Set([
    'pending',
    'waiting',
    'processing',
    'completed',
    'failed',
    'refunded',
    'cancelled'
  ]);

  return validStatuses.has(normalized) ? normalized : null;
}

module.exports = {
  mapNetworkToDataMart,
  purchaseViaDataMart,
  verifyDataMartNumber,
  checkDataMartOrderStatus,
  normalizeDataMartStatus
};

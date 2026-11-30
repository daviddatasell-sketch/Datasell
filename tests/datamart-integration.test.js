const assert = require('node:assert/strict');
const test = require('node:test');
const axios = require('axios');
const datamart = require('../datamart-integration');

const originalPost = axios.post;
const originalGet = axios.get;
const originalApiKey = process.env.DATAMART_API_KEY;

test.after(() => {
  axios.post = originalPost;
  axios.get = originalGet;
  if (originalApiKey === undefined) {
    delete process.env.DATAMART_API_KEY;
  } else {
    process.env.DATAMART_API_KEY = originalApiKey;
  }
});

test('maps each supported website network to DataMart identifiers', () => {
  assert.equal(datamart.mapNetworkToDataMart('mtn'), 'YELLO');
  assert.equal(datamart.mapNetworkToDataMart('tc'), 'TELECEL');
  assert.equal(datamart.mapNetworkToDataMart('telecel'), 'TELECEL');
  assert.equal(datamart.mapNetworkToDataMart('at'), 'AT_PREMIUM');
  assert.equal(datamart.mapNetworkToDataMart('airteltigo'), 'AT_PREMIUM');
  assert.equal(datamart.mapNetworkToDataMart('unknown'), null);
});

test('purchases use the current endpoint and an idempotency key', async () => {
  process.env.DATAMART_API_KEY = 'test-api-key';
  let request;
  axios.post = async (...args) => {
    request = args;
    return { data: { status: 'success', data: { orderReference: 'GN-TEST' } } };
  };

  const result = await datamart.purchaseViaDataMart({
    phoneNumber: '0551234567',
    network: 'YELLO',
    capacity: 1,
    idempotencyKey: 'firebase-order-id'
  });

  assert.equal(request[0], 'https://api.datamartgh.shop/api/purchase');
  assert.deepEqual(request[1], {
    phoneNumber: '0551234567',
    network: 'YELLO',
    capacity: '1',
    gateway: 'wallet'
  });
  assert.equal(request[2].headers['X-API-Key'], 'test-api-key');
  assert.equal(request[2].headers['X-Idempotency-Key'], 'firebase-order-id');
  assert.equal(result.data.orderReference, 'GN-TEST');
});

test('verification and status lookup use the documented routes', async () => {
  process.env.DATAMART_API_KEY = 'test-api-key';
  const requests = [];
  axios.post = async (...args) => {
    requests.push(args);
    return { data: { status: 'success', data: { servable: true } } };
  };
  axios.get = async (...args) => {
    requests.push(args);
    return { data: { status: 'success', data: { orderStatus: 'waiting' } } };
  };

  await datamart.verifyDataMartNumber('0551234567');
  await datamart.checkDataMartOrderStatus('GN/TEST 1');

  assert.equal(requests[0][0], 'https://api.datamartgh.shop/api/developer/verify-number');
  assert.deepEqual(requests[0][1], { phoneNumber: '0551234567' });
  assert.equal(requests[1][0], 'https://api.datamartgh.shop/api/order-status/GN%2FTEST%201');
  assert.equal(datamart.normalizeDataMartStatus('waiting'), 'waiting');
  assert.equal(datamart.normalizeDataMartStatus('not-a-status'), null);
});

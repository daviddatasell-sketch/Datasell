const test = require('node:test');
const assert = require('node:assert/strict');
const { sendSms } = require('../sms-provider');

test('sends Frog SMS with the configured sender and authentication headers', async () => {
  let request;
  const httpClient = {
    async post(url, payload, options) {
      request = { url, payload, options };
      return { data: { status: 'ACCEPTD', message: 'Message Accepted For Processing' } };
    }
  };

  const result = await sendSms('0241234567', 'Test message', {
    apiKey: 'test-key',
    username: 'test-user',
    httpClient
  });

  assert.equal(result.status, 'ACCEPTD');
  assert.equal(request.url, 'https://frogapi.wigal.com.gh/api/v3/sms/send');
  assert.deepEqual(request.payload, {
    senderid: 'Datasellgh',
    destinations: [{
      destination: '0241234567',
      msgid: request.payload.destinations[0].msgid
    }],
    message: 'Test message',
    smstype: 'text'
  });
  assert.match(request.payload.destinations[0].msgid, /^[0-9a-f-]{36}$/i);
  assert.equal(request.options.headers['API-KEY'], 'test-key');
  assert.equal(request.options.headers.USERNAME, 'test-user');
  assert.equal(request.options.timeout, 15000);
});

test('reports provider error details without exposing credentials', async () => {
  const apiKey = 'test-secret-key';
  const username = 'test-user';
  const httpClient = {
    async post() {
      const error = new Error('Request failed with status code 400');
      error.response = {
        status: 400,
        data: { message: `Invalid credentials ${apiKey} ${username}` }
      };
      throw error;
    }
  };

  await assert.rejects(
    sendSms('0241234567', 'Test message', { apiKey, username, httpClient }),
    error => {
      assert.equal(error.message, 'Frog SMS request failed (HTTP 400): Invalid credentials [redacted] [redacted]');
      return true;
    }
  );
});

test('requires both Frog credentials before making a request', async () => {
  let requestMade = false;
  const httpClient = {
    async post() {
      requestMade = true;
    }
  };

  await assert.rejects(
    sendSms('0241234567', 'Test message', { apiKey: 'test-key', username: '', httpClient }),
    /WIGAL_USERNAME is not configured/
  );
  assert.equal(requestMade, false);
});

test('reports provider responses that do not confirm message acceptance', async () => {
  const httpClient = {
    async post() {
      return { data: { status: 'INVALID_REQUEST', message: 'Bad destination' } };
    }
  };

  await assert.rejects(
    sendSms('0241234567', 'Test message', {
      apiKey: 'test-key',
      username: 'test-user',
      httpClient
    }),
    /Frog rejected SMS: Bad destination/
  );
});

const axios = require('axios');
const { randomUUID } = require('crypto');

const WIGAL_SMS_ENDPOINT = 'https://frogapi.wigal.com.gh/api/v3/sms/send';
const WIGAL_SENDER_ID = 'Datasellgh';

async function sendSms(destination, message, {
  apiKey = process.env.WIGAL_API_KEY,
  username = process.env.WIGAL_USERNAME,
  httpClient = axios
} = {}) {
  if (!apiKey) {
    throw new Error('WIGAL_API_KEY is not configured');
  }
  if (!username) {
    throw new Error('WIGAL_USERNAME is not configured');
  }

  let response;
  try {
    response = await httpClient.post(WIGAL_SMS_ENDPOINT, {
      senderid: WIGAL_SENDER_ID,
      destinations: [{
        destination,
        msgid: randomUUID()
      }],
      message,
      smstype: 'text'
    }, {
      headers: {
        'API-KEY': apiKey,
        USERNAME: username,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    });
  } catch (error) {
    const responseMessage = error.response?.data?.message || error.response?.data?.error;
    const detail = typeof responseMessage === 'string' ? responseMessage : error.message;
    const safeDetail = String(detail || 'Unknown provider error')
      .replaceAll(apiKey, '[redacted]')
      .replaceAll(username, '[redacted]')
      .replace(/\+?\d[\d\s().-]{7,}\d/g, '[phone number]')
      .slice(0, 240);
    const status = error.response?.status ? ` (HTTP ${error.response.status})` : '';
    throw new Error(`Frog SMS request failed${status}: ${safeDetail}`);
  }

  if (String(response.data?.status || '').toUpperCase() !== 'ACCEPTD') {
    throw new Error(`Frog rejected SMS: ${response.data?.message || 'Unknown provider response'}`);
  }

  return response.data;
}

module.exports = { sendSms };

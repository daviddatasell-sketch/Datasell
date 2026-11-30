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

  const response = await httpClient.post(WIGAL_SMS_ENDPOINT, {
    senderid: WIGAL_SENDER_ID,
    destination,
    msgid: randomUUID(),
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

  if (String(response.data?.status || '').toUpperCase() !== 'ACCEPTD') {
    throw new Error(`Frog rejected SMS: ${response.data?.message || 'Unknown provider response'}`);
  }

  return response.data;
}

module.exports = { sendSms };

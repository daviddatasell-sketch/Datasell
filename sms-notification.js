const { validateGhanianPhone } = require('./ghana-phone-validator');

function collectSmsRecipients(users) {
  const result = {
    requested: true,
    recipients: 0,
    missingPhone: 0,
    invalidPhone: 0
  };
  const recipients = [];

  Object.entries(users || {}).forEach(([userId, user]) => {
    const phone = user?.phone || user?.phoneNumber || '';
    if (!phone) {
      result.missingPhone += 1;
      return;
    }

    const validation = validateGhanianPhone(phone);
    if (!validation.valid) {
      result.invalidPhone += 1;
      return;
    }
    recipients.push({ userId, phone: validation.normalized });
  });
  result.recipients = recipients.length;
  return { ...result, recipientList: recipients };
}

async function sendSmsToUsers(users, message, sendSms, {
  concurrency = 8,
  onFailure = () => {}
} = {}) {
  if (!Number.isInteger(concurrency) || concurrency < 1) {
    throw new TypeError('SMS concurrency must be a positive integer');
  }
  if (typeof sendSms !== 'function') {
    throw new TypeError('An SMS sender function is required');
  }

  const { recipientList: recipients, ...result } = collectSmsRecipients(users);
  result.sent = 0;
  result.failed = 0;

  for (let offset = 0; offset < recipients.length; offset += concurrency) {
    const batch = recipients.slice(offset, offset + concurrency);
    const sends = await Promise.allSettled(batch.map(({ userId, phone }) =>
      Promise.resolve().then(() => sendSms(phone, message)).then(() => userId)
    ));

    sends.forEach((send, index) => {
      if (send.status === 'fulfilled') {
        result.sent += 1;
      } else {
        result.failed += 1;
        onFailure(batch[index].userId, send.reason);
      }
    });
  }

  return result;
}

module.exports = { collectSmsRecipients, sendSmsToUsers };

const test = require('node:test');
const assert = require('node:assert/strict');
const { sendSmsToUsers } = require('../sms-notification');

test('sends notifications to valid account phones and reports missing or invalid numbers', async () => {
  const sent = [];
  const result = await sendSmsToUsers({
    userA: { phone: '0501234567' },
    userB: { phoneNumber: '+233241234567' },
    userC: { phone: '' },
    userD: { phone: 'not-a-phone' }
  }, 'Account update', async (phone, message) => {
    sent.push({ phone, message });
  });

  assert.deepEqual(sent, [
    { phone: '0501234567', message: 'Account update' },
    { phone: '0241234567', message: 'Account update' }
  ]);
  assert.deepEqual(result, {
    requested: true,
    recipients: 2,
    sent: 2,
    failed: 0,
    missingPhone: 1,
    invalidPhone: 1
  });
});

test('limits concurrent SMS requests and reports provider failures', async () => {
  let active = 0;
  let maximumActive = 0;
  const failures = [];
  const result = await sendSmsToUsers({
    userA: { phone: '0501234567' },
    userB: { phone: '0241234567' },
    userC: { phone: '0551234567' }
  }, 'Notice', async phone => {
    active += 1;
    maximumActive = Math.max(maximumActive, active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active -= 1;
    if (phone === '0241234567') throw new Error('Provider rejected message');
  }, {
    concurrency: 2,
    onFailure: (userId, error) => failures.push({ userId, message: error.message })
  });

  assert.equal(maximumActive, 2);
  assert.equal(result.sent, 2);
  assert.equal(result.failed, 1);
  assert.deepEqual(failures, [{ userId: 'userB', message: 'Provider rejected message' }]);
});

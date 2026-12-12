'use strict';

/**
 * Order alerts over FCM. A throwaway service account is generated and set
 * before ./helpers is required, because config/env.js freezes at load.
 * No request leaves the process: every send goes through an injected fetch.
 */
const crypto = require('crypto');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
process.env.FCM_SERVICE_ACCOUNT_JSON = JSON.stringify({
  project_id: 'vegdrop-test',
  client_email: 'push@vegdrop-test.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
});

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const PushToken = require('../models/PushToken');
const push = require('../services/push');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(async () => {
  await resetDatabase();
  push.resetForTests();
});

const TOKEN = 'fcm-token-'.padEnd(40, 'x');

function fakeFetch({ sendStatus = 200 } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    if (url.includes('oauth2')) {
      return { ok: true, status: 200, json: async () => ({ access_token: 'ya29.test', expires_in: 3600 }) };
    }
    return { ok: sendStatus === 200, status: sendStatus, json: async () => ({}) };
  };
  return { impl, calls };
}

test('a device registers, and re-registering under another account moves it', async () => {
  const a = await authenticatedUser('customer');
  const b = await authenticatedUser('customer');

  const first = await api().post('/api/push/register').set(auth(a.accessToken)).send({ token: TOKEN, app: 'customer' });
  assert.equal(first.status, 204, JSON.stringify(first.body));
  await api().post('/api/push/register').set(auth(b.accessToken)).send({ token: TOKEN, app: 'customer' });

  const rows = await PushToken.find({ token: TOKEN });
  assert.equal(rows.length, 1);
  assert.equal(String(rows[0].user), String(b.user._id), 'the phone now alerts the account signed in on it');

  // Unregister is scoped to the caller: A cannot remove B's device.
  await api().post('/api/push/unregister').set(auth(a.accessToken)).send({ token: TOKEN });
  assert.equal(await PushToken.countDocuments({ token: TOKEN }), 1);
  await api().post('/api/push/unregister').set(auth(b.accessToken)).send({ token: TOKEN });
  assert.equal(await PushToken.countDocuments({ token: TOKEN }), 0);
});

test('an alert is signed, sent to FCM v1, and carries no private detail', async () => {
  const c = await authenticatedUser('customer');
  await PushToken.create({ token: TOKEN, user: c.user._id, app: 'customer' });
  const { impl, calls } = fakeFetch();

  const result = await push.notifyUser(c.user._id, { title: 'Delivered', body: 'VB123 delivered', data: { orderId: 'abc' } }, { fetchImpl: impl });
  assert.equal(result.sent, 1);

  const oauth = calls.find((call) => call.url.includes('oauth2'));
  const assertion = new URLSearchParams(oauth.init.body).get('assertion');
  assert.equal(assertion.split('.').length, 3, 'a signed JWT');

  const send = calls.find((call) => call.url.includes('fcm.googleapis.com'));
  assert.match(send.url, /projects\/vegdrop-test\/messages:send$/);
  assert.equal(send.init.headers.Authorization, 'Bearer ya29.test');
  const message = JSON.parse(send.init.body).message;
  assert.equal(message.token, TOKEN);
  assert.equal(message.notification.title, 'Delivered');
  assert.equal(message.data.orderId, 'abc');
});

test('alerts go only to devices of the app they are for', async () => {
  const rider = await authenticatedUser('delivery');
  await PushToken.create({ token: `${TOKEN}-rider`, user: rider.user._id, app: 'delivery' });
  await PushToken.create({ token: `${TOKEN}-shop`, user: rider.user._id, app: 'customer' });
  const { impl, calls } = fakeFetch();

  await push.notifyUser(rider.user._id, { title: 'New delivery job', body: 'x' }, { app: 'delivery', fetchImpl: impl });
  const sends = calls.filter((call) => call.url.includes('fcm.googleapis.com'));
  assert.equal(sends.length, 1);
  assert.equal(JSON.parse(sends[0].init.body).message.token, `${TOKEN}-rider`);
});

test('a token FCM reports as dead is deleted; a failure never throws', async () => {
  const c = await authenticatedUser('customer');
  await PushToken.create({ token: TOKEN, user: c.user._id, app: 'customer' });

  const dead = fakeFetch({ sendStatus: 404 });
  assert.equal((await push.notifyUser(c.user._id, { title: 't', body: 'b' }, { fetchImpl: dead.impl })).sent, 0);
  assert.equal(await PushToken.countDocuments({ token: TOKEN }), 0);

  await PushToken.create({ token: TOKEN, user: c.user._id, app: 'customer' });
  const down = fakeFetch({ sendStatus: 503 });
  const result = await push.notifyUser(c.user._id, { title: 't', body: 'b' }, { fetchImpl: down.impl });
  assert.equal(result.sent, 0, 'an outage is logged and swallowed');
  assert.equal(await PushToken.countDocuments({ token: TOKEN }), 1, 'and does not delete a good token');
});

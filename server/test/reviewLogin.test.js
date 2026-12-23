'use strict';

/**
 * The app-store reviewer's sign-in: one configured number, one fixed code,
 * nothing sent — and nothing beyond that.
 *
 * The variables are set here, before `./helpers` loads the app, because
 * config/env.js freezes at load (same reason as reverseOtp.test.js). `node
 * --test` gives this file its own process, so no other suite sees a review
 * number configured.
 */
const REVIEW_PHONE = '8123456789';
const REVIEW_CODE = '804615';
process.env.REVIEW_LOGIN_PHONE = `+91 81234 56789`; // normalised to REVIEW_PHONE
process.env.REVIEW_LOGIN_CODE = REVIEW_CODE;

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, createUser, auth } = require('./helpers');
const notify = require('../services/notify');
const User = require('../models/User');
const Order = require('../models/Order');
const { parseReviewLogin, isGuessableCode } = require('../config/reviewLogin');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let sent;
test.beforeEach(() => {
  sent = [];
  notify.setTransport({ name: 'recording', async send(message) { sent.push(message); } });
});
test.afterEach(() => notify.setTransport(null));

function start(body) {
  return api().post('/api/auth/otp/start').send(body);
}
function verify(challengeId, code) {
  return api().post('/api/auth/otp/verify').send({ challengeId, code });
}

/** The reviewer's path through the customer app, end to end. */
async function reviewerSignIn() {
  const lookup = await api().post('/api/auth/lookup').send({ identifier: REVIEW_PHONE, app: 'customer' });
  assert.equal(lookup.status, 200);
  assert.equal(lookup.body.exists, true);
  const s = await start({ identifier: REVIEW_PHONE, app: 'customer' });
  assert.equal(s.status, 202);
  const v = await verify(s.body.challengeId, REVIEW_CODE);
  assert.equal(v.status, 200, JSON.stringify(v.body));
  return v.body;
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

test('config: both or neither, normalised phone, digits only, no guessable codes', () => {
  assert.deepEqual(parseReviewLogin({ length: 6 }), { enabled: false, phone: '', code: '', errors: [] });

  assert.match(parseReviewLogin({ phone: '8123456789', length: 6 }).errors[0], /set together/);
  assert.match(parseReviewLogin({ code: '804615', length: 6 }).errors[0], /set together/);

  const ok = parseReviewLogin({ phone: '+91 81234-56789', code: '804615', length: 6 });
  assert.deepEqual(ok, { enabled: true, phone: '8123456789', code: '804615', errors: [] });

  assert.match(parseReviewLogin({ phone: '12345', code: '804615', length: 6 }).errors[0], /10-digit/);
  assert.match(parseReviewLogin({ phone: '8123456789', code: '80461', length: 6 }).errors[0], /exactly 6 digits/);
  assert.match(parseReviewLogin({ phone: '8123456789', code: '80461a', length: 6 }).errors[0], /exactly 6 digits/);

  for (const weak of ['000000', '777777', '123456', '456789', '987654', '012345', '121212', '123123']) {
    assert.equal(isGuessableCode(weak), true, weak);
    assert.match(parseReviewLogin({ phone: '8123456789', code: weak, length: 6 }).errors[0], /too easy/, weak);
  }
  for (const fine of ['804615', '390172', '125634']) assert.equal(isGuessableCode(fine), false, fine);
});

// ---------------------------------------------------------------------------
// The reviewer's flow
// ---------------------------------------------------------------------------

test('the review number signs in with the configured code and nothing is sent', async () => {
  const lookup = await api().post('/api/auth/lookup').send({ identifier: REVIEW_PHONE, app: 'customer' });
  assert.equal(lookup.body.exists, true, 'routes to sign-in, not the registration form');

  const s = await start({ identifier: REVIEW_PHONE, app: 'customer' });
  assert.equal(s.status, 202);
  assert.ok(s.body.challengeId);
  assert.equal(s.body.reverseAvailable, false, 'no "message us" link for a reviewer who cannot');
  assert.equal(sent.length, 0, 'no message to the review number');

  const v = await verify(s.body.challengeId, REVIEW_CODE);
  assert.equal(v.status, 200);
  assert.equal(v.body.user.role, 'customer');

  const accounts = await User.find({ phone: REVIEW_PHONE });
  assert.equal(accounts.length, 1, 'one account, created once');
  assert.equal(accounts[0].reviewAccount, true);
  assert.equal(String(accounts[0]._id), String(v.body.user.id || v.body.user._id));
});

test('the code is still single-use and attempt-capped', async () => {
  await api().post('/api/auth/lookup').send({ identifier: REVIEW_PHONE, app: 'customer' });
  const s = await start({ identifier: REVIEW_PHONE, app: 'customer' });

  const wrong = await verify(s.body.challengeId, '111222');
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.error?.code || wrong.body.code, 'OTP_INVALID');

  const right = await verify(s.body.challengeId, REVIEW_CODE);
  assert.equal(right.status, 200);

  const again = await verify(s.body.challengeId, REVIEW_CODE);
  assert.equal(again.status, 400, 'a used challenge cannot sign in twice');
});

// ---------------------------------------------------------------------------
// Where it must NOT apply
// ---------------------------------------------------------------------------

test('a real account on the review number is never opened by the fixed code', async () => {
  // Someone already owns this number: a customer created by the ordinary flow.
  const { user } = await createUser({ role: 'customer', phone: REVIEW_PHONE });

  const s = await start({ identifier: REVIEW_PHONE, app: 'customer' });
  assert.equal(s.status, 202);
  assert.equal(sent.length, 1, 'they get an ordinary code, sent to their phone');

  if (s.body.devCode !== REVIEW_CODE) {
    const v = await verify(s.body.challengeId, REVIEW_CODE);
    assert.equal(v.status, 400, 'the fixed code does not open their account');
  }

  const fresh = await User.findById(user._id);
  assert.notEqual(fresh.reviewAccount, true, 'their account is not marked');
  assert.equal(await User.countDocuments({ phone: REVIEW_PHONE }), 1, 'no second account made');
});

test('the shopkeeper and delivery apps never take the review path', async () => {
  for (const app of ['shopkeeper', 'delivery', 'admin']) {
    const lookup = await api().post('/api/auth/lookup').send({ identifier: REVIEW_PHONE, app });
    assert.equal(lookup.body.exists, false, app);
    const s = await start({ identifier: REVIEW_PHONE, app });
    assert.equal(s.status, 202, app);
    assert.equal(s.body.challengeId, null, `${app}: no challenge for a number it cannot sign in`);
  }
  assert.equal(await User.countDocuments({ phone: REVIEW_PHONE }), 0, 'no account created from those apps');
});

test('a review account promoted to another role is not reachable with the code', async () => {
  await reviewerSignIn();
  await User.updateOne({ phone: REVIEW_PHONE, role: 'customer' }, { $set: { role: 'market_owner' } });

  // The bypass looks for its own CUSTOMER account; the promoted one is not it.
  const session = await reviewerSignIn();
  assert.equal(session.user.role, 'customer');
  const promoted = await User.findOne({ phone: REVIEW_PHONE, role: 'market_owner' });
  assert.notEqual(String(promoted._id), String(session.user.id || session.user._id));
});

test('a suspended review account cannot sign in', async () => {
  await reviewerSignIn();
  await User.updateOne({ phone: REVIEW_PHONE }, { $set: { status: 'suspended' } });

  const s = await start({ identifier: REVIEW_PHONE, app: 'customer' });
  const v = await verify(s.body.challengeId, REVIEW_CODE);
  assert.equal(v.status, 403);
});

// ---------------------------------------------------------------------------
// What the account can do once in
// ---------------------------------------------------------------------------

test('the review account cannot place an order', async () => {
  const { accessToken } = await reviewerSignIn();

  const res = await api()
    .post('/api/orders')
    .set(auth(accessToken))
    .send({
      items: [{ productId: '64b000000000000000000001', quantity: 1 }],
      address: '12 Test Street, Hyderabad',
      paymentMethod: 'cod',
    });

  assert.equal(res.status, 403);
  assert.equal(res.body.error?.code || res.body.code, 'REVIEW_ACCOUNT');
  assert.equal(await Order.countDocuments(), 0);
});

test('no request can set the review mark on an account', async () => {
  const { user } = await createUser({ role: 'customer' });
  const s = await start({ phone: user.phone, app: 'customer' });
  const v = await verify(s.body.challengeId, s.body.devCode);

  const res = await api()
    .patch(`/api/users/${user._id}`)
    .set(auth(v.body.accessToken))
    .send({ reviewAccount: true });

  assert.equal(res.status, 400, '.strict() refuses the field');
  assert.notEqual((await User.findById(user._id)).reviewAccount, true);
});

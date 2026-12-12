'use strict';

/**
 * Refer a friend. REFERRAL_REWARD_PAISE is set before ./helpers is required,
 * because config/env.js freezes at load (see test/reverseOtp.test.js).
 */
process.env.REFERRAL_REWARD_PAISE = '5000'; // ₹50 each

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const wallet = require('../services/wallet');
const settlement = require('../services/settlement');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
const tomato = () =>
  Product.create({ sku: `SKU-R-${Date.now()}-${(seq += 1)}`, categoryId: 1, name: 'Tomato', pricePaise: 4000, stock: 100 });

const place = (token, productId) =>
  api().post('/api/orders').set(auth(token)).send({
    items: [{ productId: String(productId), quantity: 3 }],
    address: 'Flat 1, Road 2, Hyderabad',
    paymentMethod: 'cod',
  });

async function deliver(orderId) {
  await Order.updateOne({ _id: orderId }, { $set: { status: 'Delivered' } });
  await settlement.recordDelivery(orderId);
}

async function referredPair() {
  const referrer = await authenticatedUser('customer');
  const me = await api().get('/api/referrals/me').set(auth(referrer.accessToken));
  assert.equal(me.status, 200, JSON.stringify(me.body));
  const friend = await authenticatedUser('customer');
  const claimed = await api()
    .post('/api/referrals/claim')
    .set(auth(friend.accessToken))
    .send({ code: me.body.data.code.toLowerCase() });
  assert.equal(claimed.status, 200, JSON.stringify(claimed.body));
  return { referrer, friend, code: me.body.data.code };
}

test('a customer gets a stable referral code', async () => {
  const c = await authenticatedUser('customer');
  const a = await api().get('/api/referrals/me').set(auth(c.accessToken));
  const b = await api().get('/api/referrals/me').set(auth(c.accessToken));
  assert.match(a.body.data.code, /^VD[A-Z2-9]{6}$/);
  assert.equal(a.body.data.code, b.body.data.code);
  assert.equal(a.body.data.rewardPaise, 5000);
  assert.equal(a.body.data.canClaim, true);
});

test('both are paid once the friend\'s first order is delivered — not when it is placed', async () => {
  const { referrer, friend } = await referredPair();
  const p = await tomato();

  const placed = await place(friend.accessToken, p._id);
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  assert.equal(await wallet.getBalancePaise(friend.user._id), 0, 'nothing at placement');

  await deliver(placed.body.data.id);
  assert.equal(await wallet.getBalancePaise(friend.user._id), 5000);
  assert.equal(await wallet.getBalancePaise(referrer.user._id), 5000);

  // A second delivered order, and a replay of the first, pay nothing more.
  const again = await place(friend.accessToken, p._id);
  await deliver(again.body.data.id);
  await settlement.recordDelivery(placed.body.data.id);
  assert.equal(await wallet.getBalancePaise(friend.user._id), 5000);
  assert.equal(await wallet.getBalancePaise(referrer.user._id), 5000);

  const summary = await api().get('/api/referrals/me').set(auth(referrer.accessToken));
  assert.equal(summary.body.data.referred, 1);
  assert.equal(summary.body.data.rewarded, 1);
});

test('your own code, an unknown code and a second code are refused', async () => {
  const c = await authenticatedUser('customer');
  const me = await api().get('/api/referrals/me').set(auth(c.accessToken));

  const own = await api().post('/api/referrals/claim').set(auth(c.accessToken)).send({ code: me.body.data.code });
  assert.equal(own.status, 400);
  const unknown = await api().post('/api/referrals/claim').set(auth(c.accessToken)).send({ code: 'VDZZZZZZ' });
  assert.equal(unknown.status, 400);

  const { friend } = await referredPair();
  const other = await authenticatedUser('customer');
  const otherCode = (await api().get('/api/referrals/me').set(auth(other.accessToken))).body.data.code;
  const second = await api().post('/api/referrals/claim').set(auth(friend.accessToken)).send({ code: otherCode });
  assert.equal(second.status, 409);
});

test('a code cannot be added after the first order', async () => {
  const referrer = await authenticatedUser('customer');
  const code = (await api().get('/api/referrals/me').set(auth(referrer.accessToken))).body.data.code;
  const late = await authenticatedUser('customer');
  const p = await tomato();
  await place(late.accessToken, p._id);

  const res = await api().post('/api/referrals/claim').set(auth(late.accessToken)).send({ code });
  assert.equal(res.status, 409);
  assert.equal((await User.findById(late.user._id)).referredBy, null);
});

test('a cancelled first order pays nothing', async () => {
  const { referrer, friend } = await referredPair();
  const p = await tomato();
  const placed = await place(friend.accessToken, p._id);
  await Order.updateOne({ _id: placed.body.data.id }, { $set: { status: 'Cancelled' } });
  await settlement.recordDelivery(placed.body.data.id);
  assert.equal(await wallet.getBalancePaise(referrer.user._id), 0);
});

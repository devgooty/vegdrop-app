'use strict';

/**
 * "Delete my account" — POST /api/users/me/delete.
 *
 * Google Play requires in-app deletion for any app that creates accounts.
 * Before this route, the app's button called the admin-only DELETE /:id and
 * was always refused. These tests pin what deletion does (identity gone,
 * sessions dead, the number free to sign up again) and when it is refused
 * (an order moving, money in the wallet, a staff account).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  startTestServer,
  stopTestServer,
  resetDatabase,
  api,
  auth,
  authenticatedUser,
  signIn,
} = require('./helpers');
const User = require('../models/User');
const Order = require('../models/Order');
const wallet = require('../services/wallet');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

const del = (token, body = { confirm: 'DELETE' }) =>
  api().post('/api/users/me/delete').set(auth(token)).send(body);

test('a customer can delete their own account, and every session ends', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const phone = user.phone;

  const res = await del(accessToken);
  assert.equal(res.status, 204);

  const stored = await User.findById(user._id).lean();
  assert.equal(stored.status, 'deleted');
  assert.equal(stored.name, 'Deleted user');
  assert.equal(stored.phone, undefined);
  assert.equal(stored.email, undefined);

  // The token issued before deletion is dead.
  const me = await api().get('/api/auth/me').set(auth(accessToken));
  assert.equal(me.status, 401);

  // The number is free: signing in again makes a NEW account.
  const again = await signIn({ phone, name: 'Back again' });
  assert.notEqual(again.user.id, user._id.toHexString());
});

test('deletion needs the confirmation word, so a stray request cannot do it', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  assert.equal((await del(accessToken, {})).status, 400);
  assert.equal((await del(accessToken, { confirm: 'yes' })).status, 400);
  assert.equal((await User.findById(user._id).lean()).status, 'active');
});

test('refused while an order is still moving', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  // Written raw: this test is about the guard, not about building a valid order.
  await Order.collection.insertOne({
    orderNumber: 'T-OPEN-1',
    customer: user._id,
    status: 'Preparing',
    items: [{ product: new mongoose.Types.ObjectId(), quantity: 1 }],
  });

  const res = await del(accessToken);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'ACCOUNT_HAS_OPEN_ORDERS');
  assert.equal((await User.findById(user._id).lean()).status, 'active');
});

test('a delivered order does not block deletion, and the order keeps its record', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  await Order.collection.insertOne({ orderNumber: 'T-DONE-1', customer: user._id, status: 'Delivered' });

  assert.equal((await del(accessToken)).status, 204);
  assert.ok(await Order.collection.findOne({ orderNumber: 'T-DONE-1', customer: user._id }));
});

test('refused while the wallet holds the customer’s money', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  await wallet.credit({ userId: user._id, amountPaise: 5000, reason: 'razorpay_topup', idempotencyKey: 'test:topup:1' });

  const res = await del(accessToken);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'WALLET_NOT_EMPTY');
});

test('staff accounts cannot delete themselves from the app', async () => {
  const { accessToken } = await authenticatedUser('developer');
  const res = await del(accessToken);
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'SELF_DELETE_NOT_ALLOWED');
});

test('riders and shopkeepers can delete their accounts too', async () => {
  for (const role of ['delivery', 'shopkeeper']) {
    const { accessToken, user } = await authenticatedUser(role);
    assert.equal((await del(accessToken)).status, 204, role);
    assert.equal((await User.findById(user._id).lean()).status, 'deleted', role);
  }
});

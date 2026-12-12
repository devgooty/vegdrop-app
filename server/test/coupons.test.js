'use strict';

/**
 * Coupons: quoting, spending a use atomically, handing it back on cancel, and
 * the promise to sellers that a coupon never reduces what they are paid.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const wallet = require('../services/wallet');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
const tomato = (pricePaise = 4000) =>
  Product.create({ sku: `SKU-C-${Date.now()}-${(seq += 1)}`, categoryId: 1, name: 'Tomato', pricePaise, stock: 100 });

const place = (token, productId, quantity, extra = {}) =>
  api().post('/api/orders').set(auth(token)).send({
    items: [{ productId: String(productId), quantity }],
    address: 'Flat 1, Road 2, Hyderabad',
    paymentMethod: 'cod',
    ...extra,
  });

const createCoupon = (admin, body) =>
  api().post('/api/admin/coupons').set(auth(admin.accessToken)).send(body);

test('an admin creates a coupon and a customer gets the discount at checkout', async () => {
  const admin = await authenticatedUser('developer');
  const created = await createCoupon(admin, { code: 'fresh10', kind: 'percent', value: 10, maxDiscount: 50 });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.code, 'FRESH10', 'codes are stored upper-case');

  const customer = await authenticatedUser('customer');
  const p = await tomato(4000);

  const preview = await api()
    .post('/api/coupons/quote')
    .set(auth(customer.accessToken))
    .send({ code: 'Fresh10', basketPaise: 12000 });
  assert.equal(preview.status, 200, JSON.stringify(preview.body));
  assert.equal(preview.body.data.discountPaise, 1200);

  const res = await place(customer.accessToken, p._id, 3, { couponCode: 'fresh10' }); // ₹120
  assert.equal(res.status, 201, JSON.stringify(res.body));

  const stored = await Order.findById(res.body.data.id);
  assert.equal(stored.couponCode, 'FRESH10');
  assert.equal(stored.discountPaise, 1200);
  assert.equal(stored.totalAmountPaise, stored.subtotalPaise + stored.deliveryFeePaise - 1200);

  // The seller is paid on the lines, and the lines are full price.
  assert.equal(stored.subtotalPaise, 12000);
  assert.equal(stored.items.reduce((s, l) => s + l.lineTotalPaise, 0), 12000);
  assert.equal((await Coupon.findOne({ code: 'FRESH10' })).usedCount, 1);
});

test('a percent discount respects its cap and a flat one never exceeds the basket', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'HALF', kind: 'percent', value: 50, maxDiscount: 30 });
  await createCoupon(admin, { code: 'BIG', kind: 'flat', value: 1000 });
  const customer = await authenticatedUser('customer');

  const half = await api().post('/api/coupons/quote').set(auth(customer.accessToken)).send({ code: 'HALF', basketPaise: 20000 });
  assert.equal(half.body.data.discountPaise, 3000, '₹30 cap, not ₹100');

  const big = await api().post('/api/coupons/quote').set(auth(customer.accessToken)).send({ code: 'BIG', basketPaise: 5000 });
  assert.equal(big.body.data.discountPaise, 5000, 'never more than the basket');
});

test('the discount comes off the items, and an order is never discounted below one rupee', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'ALL', kind: 'flat', value: 5000 });
  const customer = await authenticatedUser('customer');
  const p = await tomato(4000);

  // ₹40 basket + ₹25 fee: the coupon covers the basket, never the fee.
  const small = await place(customer.accessToken, p._id, 1, { couponCode: 'ALL' });
  assert.equal(small.status, 201, JSON.stringify(small.body));
  const smallOrder = await Order.findById(small.body.data.id);
  assert.equal(smallOrder.totalAmountPaise, smallOrder.deliveryFeePaise);

  // ₹400 basket, free delivery: a ₹5,000 coupon would make it free; it stops at ₹1.
  const other = await authenticatedUser('customer');
  const res = await place(other.accessToken, p._id, 10, { couponCode: 'ALL' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const stored = await Order.findById(res.body.data.id);
  assert.equal(stored.totalAmountPaise, 100);
});

test('a once-per-customer coupon is refused the second time, and nothing moves', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'ONCE', kind: 'flat', value: 20 });
  const customer = await authenticatedUser('customer');
  const p = await tomato();

  assert.equal((await place(customer.accessToken, p._id, 2, { couponCode: 'ONCE' })).status, 201);
  const again = await place(customer.accessToken, p._id, 2, { couponCode: 'ONCE' });
  assert.equal(again.status, 400);
  assert.equal(again.body.error.code, 'COUPON_ALREADY_USED');
  assert.equal(await Order.countDocuments(), 1);
  assert.equal((await Product.findById(p._id)).stock, 98, 'a refused coupon claims no stock');
});

test('two checkouts racing for the last use: exactly one gets it', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'LAST', kind: 'flat', value: 20, usageLimit: 1 });
  const a = await authenticatedUser('customer');
  const b = await authenticatedUser('customer');
  const p = await tomato();

  const results = await Promise.all([
    place(a.accessToken, p._id, 2, { couponCode: 'LAST' }),
    place(b.accessToken, p._id, 2, { couponCode: 'LAST' }),
  ]);
  const won = results.filter((r) => r.status === 201);
  assert.equal(won.length, 1, results.map((r) => `${r.status} ${r.body.error?.code || ''}`).join(', '));
  assert.equal((await Coupon.findOne({ code: 'LAST' })).usedCount, 1);
});

test('expired, inactive, unknown and first-order coupons are refused', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'OLD', kind: 'flat', value: 20, endsAt: new Date(Date.now() - 1000).toISOString() });
  const off = await createCoupon(admin, { code: 'OFF', kind: 'flat', value: 20 });
  await api().patch(`/api/admin/coupons/${off.body.data.id}`).set(auth(admin.accessToken)).send({ active: false });
  await createCoupon(admin, { code: 'WELCOME', kind: 'flat', value: 20, firstOrderOnly: true });

  const customer = await authenticatedUser('customer');
  const quote = (code) =>
    api().post('/api/coupons/quote').set(auth(customer.accessToken)).send({ code, basketPaise: 10000 });

  assert.equal((await quote('OLD')).body.error.code, 'COUPON_EXPIRED');
  assert.equal((await quote('OFF')).body.error.code, 'COUPON_INVALID');
  assert.equal((await quote('NOPE')).body.error.code, 'COUPON_INVALID');
  assert.equal((await quote('WELCOME')).status, 200);

  const p = await tomato();
  await place(customer.accessToken, p._id, 2);
  assert.equal((await quote('WELCOME')).body.error.code, 'COUPON_FIRST_ORDER');
});

test('cancelling an order hands the coupon use back, once', async () => {
  const admin = await authenticatedUser('developer');
  await createCoupon(admin, { code: 'BACK', kind: 'flat', value: 20 });
  const customer = await authenticatedUser('customer');
  await wallet.credit({
    userId: customer.user._id,
    amountPaise: 100000,
    reason: 'admin_adjustment',
    idempotencyKey: `test-topup:${customer.user._id}`,
  });
  const p = await tomato();

  const res = await place(customer.accessToken, p._id, 2, { couponCode: 'BACK', paymentMethod: 'wallet' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  const cancel = await api()
    .patch(`/api/orders/${res.body.data.id}/status`)
    .set(auth(customer.accessToken))
    .send({ status: 'Cancelled' });
  assert.equal(cancel.status, 200, JSON.stringify(cancel.body));

  assert.equal((await Coupon.findOne({ code: 'BACK' })).usedCount, 0);
  const stored = await Order.findById(res.body.data.id);
  assert.ok(stored.couponReleasedAt);
  assert.equal(await wallet.getBalancePaise(customer.user._id), 100000, 'the discounted amount is what was paid and refunded');

  // Released once: running the release again changes nothing.
  await require('../services/coupons').release(stored);
  assert.equal((await Coupon.findOne({ code: 'BACK' })).usedCount, 0);

  // And the customer can use it again.
  assert.equal((await place(customer.accessToken, p._id, 2, { couponCode: 'BACK' })).status, 201);
});

test('only admin or developer can manage coupons; a customer cannot', async () => {
  const customer = await authenticatedUser('customer');
  const res = await api().post('/api/admin/coupons').set(auth(customer.accessToken)).send({ code: 'MINE', kind: 'flat', value: 999 });
  assert.equal(res.status, 403);
});

test('the checkout body still refuses a client-supplied discount', async () => {
  const customer = await authenticatedUser('customer');
  const p = await tomato();
  const res = await place(customer.accessToken, p._id, 2, { discountPaise: 5000 });
  assert.equal(res.status, 400);
});

// This file runs with REFERRAL_REWARD_PAISE unset, which is the shipped default.
test('referrals are off by default', async () => {
  const customer = await authenticatedUser('customer');
  const res = await api().get('/api/referrals/me').set(auth(customer.accessToken));
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, { enabled: false });
  const claim = await api().post('/api/referrals/claim').set(auth(customer.accessToken)).send({ code: 'VDABCDEF' });
  assert.equal(claim.status, 404);
});

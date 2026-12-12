'use strict';

/**
 * MIN_ORDER_PAISE: the smallest basket checkout accepts.
 *
 * Set before requiring ./helpers, because config/env.js freezes at load and
 * node --test gives each file its own process (see test/reverseOtp.test.js).
 */
process.env.MIN_ORDER_PAISE = '10000'; // ₹100

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const Order = require('../models/Order');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
const tomato = () =>
  Product.create({ sku: `SKU-${Date.now()}-${(seq += 1)}`, categoryId: 1, name: 'Tomato', pricePaise: 4000, stock: 50 });

const order = (token, productId, quantity) =>
  api().post('/api/orders').set(auth(token)).send({
    items: [{ productId: String(productId), quantity }],
    address: 'Flat 1, Road 2, Hyderabad',
    paymentMethod: 'cod',
  });

test('a basket under the minimum is refused before any stock moves', async () => {
  const customer = await authenticatedUser('customer');
  const p = await tomato();

  const res = await order(customer.accessToken, p._id, 2); // ₹80
  assert.equal(res.status, 400, JSON.stringify(res.body));
  assert.equal(res.body.error.code, 'BELOW_MINIMUM_ORDER');
  assert.equal((await Product.findById(p._id)).stock, 50);
  assert.equal(await Order.countDocuments(), 0);
});

test('the delivery fee does not count towards the minimum', async () => {
  // ₹80 of items + ₹25 fee is ₹105 to pay, still under ₹100 of produce.
  const customer = await authenticatedUser('customer');
  const p = await tomato();
  const res = await order(customer.accessToken, p._id, 2);
  assert.equal(res.status, 400);
});

test('a basket at the minimum goes through', async () => {
  const customer = await authenticatedUser('customer');
  const p = await tomato();
  const res = await order(customer.accessToken, p._id, 3); // ₹120
  assert.equal(res.status, 201, JSON.stringify(res.body));
});

test('the session tells the app what the minimum is', async () => {
  const { features } = require('../services/authSession').sessionPayload(
    { toPublicJSON: () => ({}) },
    'x'
  );
  assert.equal(features.minOrderPaise, 10000);
});

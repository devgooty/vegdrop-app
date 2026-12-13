'use strict';

/**
 * Order ratings, and the product stars computed from them.
 *
 * The stars a customer sees on a product must come from customers who received
 * it. The seed used to invent them ("4.8, 128 reviews"); these tests pin that
 * a rating can only be given for your own delivered order, only once, that it
 * moves the product's numbers by exactly what was given, and that the
 * migration wipes the invented numbers from an existing catalog.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { migrateFakeProductRatings } = require('../db/migrations');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
async function product(name) {
  seq += 1;
  return Product.create({ sku: `RATE-${seq}-${Date.now()}`, categoryId: 2, name, weight: '1kg', pricePaise: 4000, stock: 50 });
}

async function order(customerId, status, products) {
  seq += 1;
  const { insertedId } = await Order.collection.insertOne({
    orderNumber: `T-RATE-${seq}`,
    customer: customerId,
    status,
    items: products.map((p) => ({ product: p._id, name: p.name, quantity: 1, unitPricePaise: 4000 })),
  });
  return insertedId;
}

const rate = (token, id, body) => api().post(`/api/orders/${id}/rating`).set(auth(token)).send(body);

test('a delivered order can be rated once, and each product counts it exactly once', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const tomato = await product('Tomato');
  const onion = await product('Onion');
  const id = await order(user._id, 'Delivered', [tomato, onion]);

  const res = await rate(accessToken, id, { stars: 4, comment: 'Fresh, a bit late' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.rating.stars, 4);

  for (const p of [tomato, onion]) {
    const stored = await Product.findById(p._id).lean();
    assert.equal(stored.ratingCount, 1);
    assert.equal(stored.ratingSum, 4);
    assert.equal(stored.rating, 4);
    assert.equal(stored.reviews, 1);
  }

  const again = await rate(accessToken, id, { stars: 1 });
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'ALREADY_RATED');
  assert.equal((await Product.findById(tomato._id).lean()).ratingCount, 1, 'a second try must not count');
});

test('the product rating is the average of real ratings', async () => {
  const tomato = await product('Tomato');
  for (const stars of [5, 4, 4]) {
    const { accessToken, user } = await authenticatedUser('customer');
    const id = await order(user._id, 'Delivered', [tomato]);
    assert.equal((await rate(accessToken, id, { stars })).status, 200);
  }
  const stored = await Product.findById(tomato._id).lean();
  assert.equal(stored.reviews, 3);
  assert.equal(stored.rating, 4.3);
});

test('an order that is not delivered cannot be rated', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const id = await order(user._id, 'Preparing', [await product('Tomato')]);
  const res = await rate(accessToken, id, { stars: 5 });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'NOT_DELIVERED');
});

test("nobody can rate someone else's order", async () => {
  const owner = await authenticatedUser('customer');
  const stranger = await authenticatedUser('customer');
  const tomato = await product('Tomato');
  const id = await order(owner.user._id, 'Delivered', [tomato]);

  const res = await rate(stranger.accessToken, id, { stars: 1 });
  assert.equal(res.status, 404);
  assert.equal((await Product.findById(tomato._id).lean()).ratingCount, 0);
});

test('stars outside 1–5 are refused', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const id = await order(user._id, 'Delivered', [await product('Tomato')]);
  assert.equal((await rate(accessToken, id, { stars: 0 })).status, 400);
  assert.equal((await rate(accessToken, id, { stars: 6 })).status, 400);
  assert.equal((await rate(accessToken, id, { stars: 4.5 })).status, 400);
});

test('the migration wipes invented ratings and leaves real ones alone', async () => {
  // A row as the old seed wrote it: numbers, and no real counters.
  await Product.collection.insertOne({ sku: 'OLD-SEED-1', categoryId: 1, name: 'Spinach', pricePaise: 3500, stock: 5, rating: 4.8, reviews: 128 });
  // A row with a real rating.
  await Product.collection.insertOne({ sku: 'REAL-1', categoryId: 1, name: 'Okra', pricePaise: 3500, stock: 5, rating: 3, reviews: 2, ratingSum: 6, ratingCount: 2 });

  assert.equal((await migrateFakeProductRatings()).cleared, 1);
  const old = await Product.collection.findOne({ sku: 'OLD-SEED-1' });
  assert.equal(old.rating, 0);
  assert.equal(old.reviews, 0);
  const real = await Product.collection.findOne({ sku: 'REAL-1' });
  assert.equal(real.rating, 3);
  assert.equal(real.reviews, 2);

  assert.equal((await migrateFakeProductRatings()).cleared, 0, 'idempotent');
});

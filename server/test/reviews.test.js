'use strict';

/** Stars after delivery: once per order, customer only, totals kept atomically. */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
async function deliveredShopOrder({ status = 'Delivered' } = {}) {
  const customer = await authenticatedUser('customer');
  const shop = await authenticatedUser('shopkeeper');
  const rider = await authenticatedUser('delivery');
  const product = await Product.create({ sku: `R-${(seq += 1)}-${Date.now()}`, categoryId: 1, name: 'Tomato', pricePaise: 4000, stock: 5 });
  const order = await Order.create({
    orderNumber: `T${Date.now()}${seq}`,
    customer: customer.user._id,
    customerName: 'C',
    phone: '9000000001',
    address: 'Somewhere',
    items: [{ product: product._id, name: 'Tomato', unitPricePaise: 4000, quantity: 1, lineTotalPaise: 4000 }],
    subtotalPaise: 4000,
    deliveryFeePaise: 0,
    totalAmountPaise: 4000,
    paymentMethod: 'cod',
    paymentStatus: 'paid',
    status,
    shop: shop.user._id,
    shopName: 'Anand',
    assignedTo: rider.user._id,
    riderAcceptedAt: new Date(),
  });
  return { customer, shop, rider, order };
}

const rate = (token, id, body) => api().post(`/api/orders/${id}/review`).set(auth(token)).send(body);

test('a customer rates the shop and the rider once, and the totals move', async () => {
  const { customer, shop, rider, order } = await deliveredShopOrder();
  const res = await rate(customer.accessToken, order._id, { seller: 4, rider: 5, comment: 'Fresh' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.data.review.seller, 4);

  const s = await User.findById(shop.user._id).lean();
  const r = await User.findById(rider.user._id).lean();
  assert.deepEqual([s.shop.rating.sum, s.shop.rating.count], [4, 1]);
  assert.deepEqual([r.rider.rating.sum, r.rider.rating.count], [5, 1]);

  const again = await rate(customer.accessToken, order._id, { seller: 1 });
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'ALREADY_REVIEWED');
  assert.equal((await User.findById(shop.user._id).lean()).shop.rating.count, 1);
});

test('two reviews racing count once', async () => {
  const { customer, shop, order } = await deliveredShopOrder();
  const results = await Promise.all([1, 2, 3].map(() => rate(customer.accessToken, order._id, { seller: 5 })));
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal((await User.findById(shop.user._id).lean()).shop.rating.count, 1);
});

test('an order still on its way cannot be rated', async () => {
  const { customer, order } = await deliveredShopOrder({ status: 'Out for Delivery' });
  const res = await rate(customer.accessToken, order._id, { seller: 5 });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'NOT_DELIVERED');
});

test("nobody else can rate a customer's order", async () => {
  const { order } = await deliveredShopOrder();
  const stranger = await authenticatedUser('customer');
  assert.equal((await rate(stranger.accessToken, order._id, { seller: 1 })).status, 404);
  const shopkeeper = await authenticatedUser('shopkeeper');
  assert.equal((await rate(shopkeeper.accessToken, order._id, { seller: 5 })).status, 403);
});

test('stars outside 1-5 are refused', async () => {
  const { customer, order } = await deliveredShopOrder();
  assert.equal((await rate(customer.accessToken, order._id, { seller: 6 })).status, 400);
  assert.equal((await rate(customer.accessToken, order._id, { seller: 0 })).status, 400);
});

test('the rider sees their own average on their profile', async () => {
  const { customer, rider, order } = await deliveredShopOrder();
  await rate(customer.accessToken, order._id, { seller: 3, rider: 4 });
  const me = (await User.findById(rider.user._id)).toPublicJSON();
  assert.deepEqual(me.rating, { average: 4, count: 1 });
});

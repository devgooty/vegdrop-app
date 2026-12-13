'use strict';

/**
 * "Report a problem" on a delivered order, and how an operator settles it.
 *
 * Pins: only the customer's own delivered order, inside 48 hours, once;
 * items named must be on the order; a refund lands in the wallet once, is
 * capped at the order total, and two settles cannot both apply.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Order = require('../models/Order');
const Product = require('../models/Product');
const OrderIssue = require('../models/OrderIssue');
const wallet = require('../services/wallet');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
async function product(name) {
  seq += 1;
  return Product.create({ sku: `ISSUE-${seq}-${Date.now()}`, categoryId: 2, name, weight: '1kg', pricePaise: 4000, stock: 50 });
}

async function order(customerId, { status = 'Delivered', deliveredAt = new Date(), products = [] } = {}) {
  seq += 1;
  const { insertedId } = await Order.collection.insertOne({
    orderNumber: `T-ISSUE-${seq}`,
    customer: customerId,
    status,
    totalAmountPaise: 8000,
    items: products.map((p) => ({ product: p._id, name: p.name, quantity: 2, unitPricePaise: 4000 })),
    statusHistory: status === 'Delivered' ? [{ status: 'Delivered', at: deliveredAt }] : [],
    updatedAt: deliveredAt,
  });
  return insertedId;
}

const report = (token, id, body) => api().post(`/api/orders/${id}/issue`).set(auth(token)).send(body);
const resolve = (token, id, body) => api().post(`/api/developer/issues/${id}/resolve`).set(auth(token)).send(body);

test('a customer reports a missing item once, and can read it back', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const tomato = await product('Tomato');
  const id = await order(user._id, { products: [tomato] });

  const res = await report(accessToken, id, {
    kind: 'missing',
    note: 'Only one pack came',
    items: [{ productId: String(tomato._id), quantity: 1 }],
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.issue.status, 'open');
  assert.equal(res.body.data.issue.items[0].name, 'Tomato');

  const read = await api().get(`/api/orders/${id}/issue`).set(auth(accessToken));
  assert.equal(read.body.data.issue.kind, 'missing');

  const again = await report(accessToken, id, { kind: 'damaged' });
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'ALREADY_REPORTED');
});

test('reports are refused for undelivered, old, foreign or mismatched orders', async () => {
  const { accessToken, user } = await authenticatedUser('customer');
  const other = await authenticatedUser('customer');
  const tomato = await product('Tomato');
  const onion = await product('Onion');

  const pending = await order(user._id, { status: 'Preparing', products: [tomato] });
  assert.equal((await report(accessToken, pending, { kind: 'damaged' })).body.error.code, 'NOT_DELIVERED');

  const old = await order(user._id, { deliveredAt: new Date(Date.now() - 49 * 3600 * 1000), products: [tomato] });
  assert.equal((await report(accessToken, old, { kind: 'damaged' })).body.error.code, 'ISSUE_WINDOW_CLOSED');

  const theirs = await order(other.user._id, { products: [tomato] });
  assert.equal((await report(accessToken, theirs, { kind: 'damaged' })).status, 404);

  const mine = await order(user._id, { products: [tomato] });
  const notOnOrder = await report(accessToken, mine, { kind: 'missing', items: [{ productId: String(onion._id), quantity: 1 }] });
  assert.equal(notOnOrder.body.error.code, 'ITEM_NOT_IN_ORDER');
  const tooMany = await report(accessToken, mine, { kind: 'missing', items: [{ productId: String(tomato._id), quantity: 3 }] });
  assert.equal(tooMany.body.error.code, 'ITEM_NOT_IN_ORDER');

  const vague = await report(accessToken, mine, { kind: 'other' });
  assert.equal(vague.body.error.code, 'NOTE_REQUIRED');

  assert.equal(await OrderIssue.countDocuments(), 0);
});

test('a developer resolves with a refund that lands in the wallet exactly once', async () => {
  const customer = await authenticatedUser('customer');
  const dev = await authenticatedUser('developer');
  const tomato = await product('Tomato');
  const id = await order(customer.user._id, { products: [tomato] });
  const filed = await report(customer.accessToken, id, { kind: 'damaged', note: 'Squashed' });
  const issueId = filed.body.data.issue.id;

  const list = await api().get('/api/developer/issues?status=open').set(auth(dev.accessToken));
  assert.equal(list.status, 200);
  assert.equal(list.body.data.open, 1);
  assert.equal(list.body.data.issues[0].order.orderNumber.startsWith('T-ISSUE-'), true);

  const tooBig = await resolve(dev.accessToken, issueId, { status: 'resolved', refund: 81 });
  assert.equal(tooBig.body.error.code, 'REFUND_TOO_LARGE');

  const ok = await resolve(dev.accessToken, issueId, { status: 'resolved', refund: 40, note: 'Sorry' });
  assert.equal(ok.status, 200);
  assert.equal(await wallet.getBalancePaise(customer.user._id), 4000);

  const twice = await resolve(dev.accessToken, issueId, { status: 'resolved', refund: 40 });
  assert.equal(twice.body.error.code, 'ALREADY_SETTLED');
  assert.equal(await wallet.getBalancePaise(customer.user._id), 4000, 'a second settle must not pay again');

  const seen = await api().get(`/api/orders/${id}/issue`).set(auth(customer.accessToken));
  assert.equal(seen.body.data.issue.status, 'resolved');
  assert.equal(seen.body.data.issue.resolution.refund, 40);
});

test('a rejected report carries no refund, and only developers can settle', async () => {
  const customer = await authenticatedUser('customer');
  const dev = await authenticatedUser('developer');
  const tomato = await product('Tomato');
  const id = await order(customer.user._id, { products: [tomato] });
  const issueId = (await report(customer.accessToken, id, { kind: 'quality' })).body.data.issue.id;

  assert.equal((await resolve(customer.accessToken, issueId, { status: 'resolved', refund: 80 })).status, 403);
  assert.equal((await resolve(dev.accessToken, issueId, { status: 'rejected', refund: 10 })).body.error.code, 'REFUND_ON_REJECT');

  const rejected = await resolve(dev.accessToken, issueId, { status: 'rejected', note: 'Photo shows fresh produce' });
  assert.equal(rejected.status, 200);
  assert.equal(await wallet.getBalancePaise(customer.user._id), 0);
});

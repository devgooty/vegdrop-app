'use strict';

/**
 * Back-in-stock alerts: follow a sold-out product, and the app is handed it
 * once it is in stock again — whichever path put the stock back.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const StockAlert = require('../models/StockAlert');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
async function product(name, stock) {
  seq += 1;
  return Product.create({ sku: `ALERT-${seq}-${Date.now()}`, categoryId: 2, name, weight: '1kg', pricePaise: 4000, stock });
}

test('a followed product is handed back once it is in stock, then forgotten', async () => {
  const { accessToken } = await authenticatedUser('customer');
  const tomato = await product('Tomato', 0);
  const onion = await product('Onion', 0);

  for (const p of [tomato, onion]) {
    const res = await api().post('/api/stock-alerts').set(auth(accessToken)).send({ productId: String(p._id) });
    assert.equal(res.status, 201);
  }
  // Following twice is not two alerts.
  await api().post('/api/stock-alerts').set(auth(accessToken)).send({ productId: String(tomato._id) });
  assert.equal(await StockAlert.countDocuments(), 2);

  const none = await api().post('/api/stock-alerts/claim').set(auth(accessToken));
  assert.deepEqual(none.body.data.products, []);

  // Stock back by a direct write — no hook on the write path is needed.
  await Product.updateOne({ _id: tomato._id }, { $inc: { stock: 5 } });
  const ready = await api().post('/api/stock-alerts/claim').set(auth(accessToken));
  assert.deepEqual(ready.body.data.products.map((p) => p.name), ['Tomato']);

  const list = await api().get('/api/stock-alerts').set(auth(accessToken));
  assert.deepEqual(list.body.data.productIds, [String(onion._id)], 'a claimed alert is gone; the other stays');

  const again = await api().post('/api/stock-alerts/claim').set(auth(accessToken));
  assert.deepEqual(again.body.data.products, [], 'a claimed alert fires once');
});

test('alerts are per customer, removable, and refuse unknown products', async () => {
  const a = await authenticatedUser('customer');
  const b = await authenticatedUser('customer');
  const tomato = await product('Tomato', 0);

  await api().post('/api/stock-alerts').set(auth(a.accessToken)).send({ productId: String(tomato._id) });
  await Product.updateOne({ _id: tomato._id }, { $set: { stock: 3 } });
  const theirs = await api().post('/api/stock-alerts/claim').set(auth(b.accessToken));
  assert.deepEqual(theirs.body.data.products, [], "one customer cannot claim another's alert");

  assert.equal((await api().delete(`/api/stock-alerts/${tomato._id}`).set(auth(a.accessToken))).status, 204);
  assert.equal(await StockAlert.countDocuments(), 0);

  const ghost = await api().post('/api/stock-alerts').set(auth(a.accessToken)).send({ productId: '64b000000000000000000000' });
  assert.equal(ghost.status, 404);

  assert.equal((await api().get('/api/stock-alerts')).status, 401);
});

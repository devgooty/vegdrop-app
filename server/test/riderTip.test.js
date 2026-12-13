'use strict';

/**
 * Tipping the rider: from the customer's wallet to the rider's, all of it,
 * once, only for a delivered order with a rider.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Order = require('../models/Order');
const wallet = require('../services/wallet');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
async function setup({ status = 'Delivered', balancePaise = 10000, withRider = true } = {}) {
  const customer = await authenticatedUser('customer');
  const rider = await authenticatedUser('delivery');
  if (balancePaise > 0) {
    await wallet.credit({ userId: customer.user._id, amountPaise: balancePaise, reason: 'razorpay_topup', idempotencyKey: `seed:${Date.now()}:${seq}` });
  }
  seq += 1;
  const { insertedId } = await Order.collection.insertOne({
    orderNumber: `T-TIP-${seq}`,
    customer: customer.user._id,
    assignedTo: withRider ? rider.user._id : null,
    status,
    items: [],
  });
  return { customer, rider, orderId: insertedId };
}

const tip = (token, id, amount) => api().post(`/api/orders/${id}/tip`).set(auth(token)).send({ amount });

test('a tip moves from customer to rider once', async () => {
  const { customer, rider, orderId } = await setup();
  const res = await tip(customer.accessToken, orderId, 30);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.tip.amount, 30);
  assert.equal(await wallet.getBalancePaise(customer.user._id), 7000);
  assert.equal(await wallet.getBalancePaise(rider.user._id), 3000);

  const again = await tip(customer.accessToken, orderId, 30);
  assert.equal(again.body.error.code, 'ALREADY_TIPPED');
  assert.equal(await wallet.getBalancePaise(customer.user._id), 7000);
  assert.equal(await wallet.getBalancePaise(rider.user._id), 3000);

  // Two taps at once still move the money once.
  const race = await setup();
  const [a, b] = await Promise.all([tip(race.customer.accessToken, race.orderId, 20), tip(race.customer.accessToken, race.orderId, 20)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  assert.equal(await wallet.getBalancePaise(race.rider.user._id), 2000);
});

test('no tip without money, delivery, a rider, or ownership', async () => {
  const broke = await setup({ balancePaise: 0 });
  const poor = await tip(broke.customer.accessToken, broke.orderId, 20);
  assert.equal(poor.status, 402);
  assert.equal((await Order.findById(broke.orderId).lean()).tip, undefined, 'a failed payment stamps nothing');

  const early = await setup({ status: 'Out for Delivery' });
  assert.equal((await tip(early.customer.accessToken, early.orderId, 20)).body.error.code, 'NOT_DELIVERED');

  const riderless = await setup({ withRider: false });
  assert.equal((await tip(riderless.customer.accessToken, riderless.orderId, 20)).body.error.code, 'NO_RIDER');

  const stranger = await authenticatedUser('customer');
  assert.equal((await tip(stranger.accessToken, early.orderId, 20)).status, 404);

  assert.equal((await tip(early.customer.accessToken, early.orderId, 500)).status, 400);
});

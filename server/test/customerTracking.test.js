'use strict';

/**
 * Customer-side live tracking: the rider's position and an arrival estimate,
 * only while the order is out for delivery, only to the order's customer,
 * and never from a stale fix.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Order = require('../models/Order');
const User = require('../models/User');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

const HOME = { lat: 17.385, lng: 78.4867 };
let seq = 0;

async function setup({ status = 'Out for Delivery', fixAgeSeconds = 5, riderOffsetDeg = 0.01 } = {}) {
  const customer = await authenticatedUser('customer');
  const rider = await authenticatedUser('delivery');
  await User.updateOne(
    { _id: rider.user._id },
    {
      $set: {
        'rider.lastLocation': { type: 'Point', coordinates: [HOME.lng, HOME.lat + riderOffsetDeg] },
        'rider.lastLocationAt': new Date(Date.now() - fixAgeSeconds * 1000),
      },
    }
  );
  seq += 1;
  const { insertedId } = await Order.collection.insertOne({
    orderNumber: `T-TRACK-${seq}`,
    customer: customer.user._id,
    assignedTo: rider.user._id,
    status,
    items: [],
    deliveryLocation: { type: 'Point', coordinates: [HOME.lng, HOME.lat] },
  });
  return { customer, rider, orderId: insertedId };
}

const track = (token, id) => api().get(`/api/orders/${id}/tracking`).set(auth(token));

test('out for delivery: the customer sees the rider and a sane estimate', async () => {
  const { customer, orderId } = await setup();
  const res = await track(customer.accessToken, orderId);
  assert.equal(res.status, 200);
  const d = res.body.data;
  assert.ok(Math.abs(d.rider.lat - (HOME.lat + 0.01)) < 1e-9);
  // 0.01° of latitude is ~1.11 km; at 18 km/h with the road factor that is ~6 minutes.
  assert.ok(d.distanceMeters > 1050 && d.distanceMeters < 1170, `distance ${d.distanceMeters}`);
  assert.ok(d.etaMinutes >= 5 && d.etaMinutes <= 7, `eta ${d.etaMinutes}`);
});

test('no position before the order leaves, from a stale fix, or for anyone else', async () => {
  const early = await setup({ status: 'Preparing' });
  const before = await track(early.customer.accessToken, early.orderId);
  assert.equal(before.body.data.rider, null);
  assert.equal(before.body.data.etaMinutes, null);

  const stale = await setup({ fixAgeSeconds: 60 * 60 });
  assert.equal((await track(stale.customer.accessToken, stale.orderId)).body.data.rider, null);

  const near = await setup({ riderOffsetDeg: 0.0001 });
  assert.equal((await track(near.customer.accessToken, near.orderId)).body.data.etaMinutes, 2, 'floored at two minutes');

  const stranger = await authenticatedUser('customer');
  assert.equal((await track(stranger.accessToken, near.orderId)).status, 404);
  assert.equal((await track(near.rider.accessToken, near.orderId)).status, 403);
});

'use strict';

/**
 * Booked delivery windows: what is offered, what checkout accepts, and that
 * the rider is not asked for until shortly before the window opens.
 * Runs on the default windows (07-09, 09-11, 17-19, 19-21 IST).
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const Order = require('../models/Order');
const slots = require('../services/deliverySlots');
const dispatch = require('../services/dispatch');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

let seq = 0;
const tomato = () =>
  Product.create({ sku: `SKU-S-${Date.now()}-${(seq += 1)}`, categoryId: 1, name: 'Tomato', pricePaise: 4000, stock: 100 });

test('windows are computed in IST and respect the booking lead', () => {
  // 06:00 IST on 12 Dec 2026 = 00:30 UTC.
  const now = new Date('2026-12-12T00:30:00Z');
  const list = slots.available(now);
  // 07:00 is only 60 min away (< 90 min lead), so today starts at 09:00.
  assert.equal(list[0].label, '09:00-11:00');
  assert.equal(list[0].start.toISOString(), '2026-12-12T03:30:00.000Z');
  assert.equal(list[0].dayOffset, 0);
  assert.ok(list.some((s) => s.dayOffset === 1 && s.label === '07:00-09:00'), 'tomorrow morning is bookable');
});

test('checkout stores a booked window and refuses one not on offer', async () => {
  const customer = await authenticatedUser('customer');
  const p = await tomato();
  const offered = (await api().get('/api/delivery-slots')).body.data;
  assert.equal(offered.enabled, true);
  const slot = offered.slots[offered.slots.length - 1];

  const body = (extra) => ({
    items: [{ productId: String(p._id), quantity: 3 }],
    address: 'Flat 1, Road 2, Hyderabad',
    paymentMethod: 'cod',
    ...extra,
  });

  const ok = await api().post('/api/orders').set(auth(customer.accessToken)).send(body({ deliverySlotStart: slot.start }));
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  const stored = await Order.findById(ok.body.data.id);
  assert.equal(stored.deliverySlot.start.toISOString(), slot.start);
  assert.equal(stored.deliverySlot.end.toISOString(), slot.end);

  const threeAm = new Date(new Date(slot.start).getTime() - 6 * 3600 * 1000).toISOString();
  const bad = await api().post('/api/orders').set(auth(customer.accessToken)).send(body({ deliverySlotStart: threeAm }));
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'SLOT_UNAVAILABLE');
  assert.equal(await Order.countDocuments(), 1, 'a refused slot places nothing');
});

test('no rider is asked for until the window is close, then dispatch proceeds', async () => {
  const customer = await authenticatedUser('customer');
  const shop = await authenticatedUser('shopkeeper');
  const p = await tomato();
  const res = await api().post('/api/orders').set(auth(customer.accessToken)).send({
    items: [{ productId: String(p._id), quantity: 3 }],
    address: 'Flat 1, Road 2, Hyderabad',
    paymentMethod: 'cod',
  });
  const id = res.body.data.id;

  const later = new Date(Date.now() + 5 * 3600 * 1000);
  await Order.updateOne(
    { _id: id },
    { $set: { shop: shop.user._id, status: 'Preparing', deliverySlot: { start: later, end: new Date(later.getTime() + 7200000) } } }
  );
  assert.equal((await dispatch.offerShopOrderToNearestRider(id)).reason, 'SLOT_NOT_DUE');
  assert.equal(await Order.countDocuments({ _id: id, ...slots.dueClause() }), 0, 'the sweeper skips it too');

  const soon = new Date(Date.now() + 10 * 60 * 1000);
  await Order.updateOne({ _id: id }, { $set: { 'deliverySlot.start': soon } });
  assert.notEqual((await dispatch.offerShopOrderToNearestRider(id)).reason, 'SLOT_NOT_DUE');
  assert.equal(await Order.countDocuments({ _id: id, ...slots.dueClause() }), 1);
});

test('an order with no window is always due', async () => {
  assert.equal(slots.notYetDue({}), false);
  assert.equal(slots.notYetDue({ deliverySlot: { start: null } }), false);
});

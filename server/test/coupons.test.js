'use strict';

/**
 * Promo codes: a developer issues one, a customer redeems it into their
 * wallet once, and it can never be redeemed past its limit.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const { Coupon } = require('../models/Coupon');
const wallet = require('../services/wallet');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

const redeem = (token, code) => api().post('/api/wallet/redeem').set(auth(token)).send({ code });

test('a developer issues a code; a customer redeems it into the wallet once', async () => {
  const dev = await authenticatedUser('developer');
  const made = await api().post('/api/developer/coupons').set(auth(dev.accessToken)).send({ code: 'fresh50', amount: 50, maxRedemptions: 100 });
  assert.equal(made.status, 201);
  assert.equal(made.body.data.coupon.code, 'FRESH50');

  const dup = await api().post('/api/developer/coupons').set(auth(dev.accessToken)).send({ code: 'FRESH50', amount: 10, maxRedemptions: 1 });
  assert.equal(dup.body.error.code, 'CODE_TAKEN');

  const { accessToken, user } = await authenticatedUser('customer');
  const ok = await redeem(accessToken, 'fresh50');
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.credited, 50);
  assert.equal(await wallet.getBalancePaise(user._id), 5000);

  const twice = await redeem(accessToken, 'FRESH50');
  assert.equal(twice.body.error.code, 'ALREADY_REDEEMED');
  assert.equal(await wallet.getBalancePaise(user._id), 5000);

  const list = await api().get('/api/developer/coupons').set(auth(dev.accessToken));
  assert.equal(list.body.data.coupons[0].redeemedCount, 1);
});

test('a code cannot be redeemed past its limit, even by a race', async () => {
  await Coupon.create({ code: 'LAST1', amountPaise: 2000, maxRedemptions: 1 });
  const a = await authenticatedUser('customer');
  const b = await authenticatedUser('customer');
  const [ra, rb] = await Promise.all([redeem(a.accessToken, 'LAST1'), redeem(b.accessToken, 'LAST1')]);
  assert.deepEqual([ra.status, rb.status].sort(), [200, 409]);
  const total = (await wallet.getBalancePaise(a.user._id)) + (await wallet.getBalancePaise(b.user._id));
  assert.equal(total, 2000, 'exactly one customer is credited');
  assert.equal((await Coupon.findOne({ code: 'LAST1' }).lean()).redeemedCount, 1);
});

test('expired, switched-off and unknown codes all answer the same', async () => {
  const dev = await authenticatedUser('developer');
  await Coupon.create({ code: 'OLDONE', amountPaise: 1000, maxRedemptions: 10, expiresAt: new Date(Date.now() - 1000) });
  const off = await Coupon.create({ code: 'OFFNOW', amountPaise: 1000, maxRedemptions: 10 });
  await api().post(`/api/developer/coupons/${off._id}/active`).set(auth(dev.accessToken)).send({ active: false });

  const { accessToken, user } = await authenticatedUser('customer');
  for (const code of ['OLDONE', 'OFFNOW', 'NOSUCH']) {
    const res = await redeem(accessToken, code);
    assert.equal(res.status, 404, code);
    assert.equal(res.body.error.code, 'INVALID_COUPON', code);
  }
  assert.equal(await wallet.getBalancePaise(user._id), 0);

  const cust = await authenticatedUser('customer');
  assert.equal((await api().post('/api/developer/coupons').set(auth(cust.accessToken)).send({ code: 'HACK', amount: 500, maxRedemptions: 1 })).status, 403);
});

'use strict';

/**
 * The shopkeeper's Edit Profile modal.
 *
 * It used to save to localStorage only, so a shop's name and address vanished on
 * a new phone, and its "permanently locked" Shop No was a flag anyone could
 * clear with the browser's site data. It now writes `shop.name`/`shop.address`
 * through PATCH /shops/me and reads them back from GET /shops/me.
 *
 * "A new device" is modelled as a second, independent sign-in for the same
 * number: a fresh session shares nothing with the first except the server.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  startTestServer,
  stopTestServer,
  resetDatabase,
  api,
  auth,
  authenticatedUser,
  signIn,
} = require('./helpers');

const User = require('../models/User');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

test('a saved shop name and address come back on a second device', async () => {
  const first = await authenticatedUser('shopkeeper');

  const save = await api()
    .patch('/api/shops/me')
    .set(auth(first.accessToken))
    .send({ name: '  Ravi Vegetables  ', address: 'Shop 14, Main Road, Kukatpally' });
  assert.equal(save.status, 200);
  assert.equal(save.body.data.updated, true);

  const second = await signIn({ phone: first.user.phone });
  assert.notEqual(second.accessToken, first.accessToken, 'a genuinely separate session');

  const me = await api().get('/api/shops/me').set(auth(second.accessToken));
  assert.equal(me.status, 200);
  // Trimmed on the way in, so a stray space typed on a phone keyboard does not
  // end up on the customer's shop card.
  assert.equal(me.body.data.name, 'Ravi Vegetables');
  assert.equal(me.body.data.address, 'Shop 14, Main Road, Kukatpally');
});

test('the modal writes the same address the shop pin flow does — there is only one', async () => {
  const shop = await authenticatedUser('shopkeeper');

  await api()
    .put('/api/shops/me/location')
    .set(auth(shop.accessToken))
    .send({ lat: 17.385, lng: 78.4867, name: 'Ravi Vegetables', address: 'Old address' });

  await api()
    .patch('/api/shops/me')
    .set(auth(shop.accessToken))
    .send({ name: 'Ravi Vegetables', address: 'New address' });

  const stored = await User.findById(shop.user._id).select('shop').lean();
  assert.equal(stored.shop.address, 'New address');
  // The pin is untouched by a details edit.
  assert.deepEqual(stored.shop.location.coordinates, [78.4867, 17.385]);
});

test('a Shop No is refused, not silently dropped', async () => {
  const shop = await authenticatedUser('shopkeeper');

  const res = await api()
    .patch('/api/shops/me')
    .set(auth(shop.accessToken))
    .send({ name: 'Ravi Vegetables', shopNo: 'A-12' });
  assert.equal(res.status, 400);

  // Refused as a whole: the valid half of the body was not written either.
  const stored = await User.findById(shop.user._id).select('shop').lean();
  assert.equal(stored.shop.name, '');
  assert.equal(stored.shop.shopNo, undefined);
});

test('a blank name or a blank address is refused rather than stored', async () => {
  const shop = await authenticatedUser('shopkeeper');

  await api()
    .patch('/api/shops/me')
    .set(auth(shop.accessToken))
    .send({ name: 'Ravi Vegetables', address: '12 Main Road' });

  for (const body of [{ name: '   ' }, { address: '' }]) {
    const res = await api().patch('/api/shops/me').set(auth(shop.accessToken)).send(body);
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
  }

  const me = await api().get('/api/shops/me').set(auth(shop.accessToken));
  assert.equal(me.body.data.name, 'Ravi Vegetables');
  assert.equal(me.body.data.address, '12 Main Road');
});

test('a customer cannot write shop details', async () => {
  const customer = await authenticatedUser('customer');

  const res = await api()
    .patch('/api/shops/me')
    .set(auth(customer.accessToken))
    .send({ name: 'Not a shop' });
  assert.equal(res.status, 403);
});

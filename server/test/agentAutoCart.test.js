'use strict';

/**
 * "Order these" fills the cart — never places an order.
 *
 * When the customer asks the helper to order, buy or add (in any language),
 * the preview comes back marked `cartAction: 'added_to_cart'` and the client
 * fills the cart without a tap. Three things are pinned here:
 *
 *  - the server, not the model, decides: more than ten packs of a line, or a
 *    basket with nothing sellable, stays a preview to tap;
 *  - a carted preview cannot then be confirmed, so the customer's next "yes"
 *    cannot place an order for what is already in their cart;
 *  - asking for a recipe alone still adds nothing.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { startTestServer, stopTestServer, resetDatabase, api, auth, authenticatedUser } = require('./helpers');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { withCartAction, AUTO_CART_MAX_PACKS } = require('../services/agent/runTurn');

test.before(startTestServer);
test.after(stopTestServer);
test.beforeEach(resetDatabase);

const line = (quantity, extra = {}) => ({ productId: 'p', name: 'Tomato', quantity, ...extra });

test('a wanted basket within the cap goes to the cart', () => {
  assert.equal(withCartAction({ lines: [line(2), line(AUTO_CART_MAX_PACKS)] }, true).cartAction, 'added_to_cart');
});

test('an unwanted basket is a preview only', () => {
  assert.equal(withCartAction({ lines: [line(2)] }, false).cartAction, 'preview_only');
});

test('more than ten packs of one line needs a tap', () => {
  const out = withCartAction({ lines: [line(2), line(AUTO_CART_MAX_PACKS + 1)] }, true);
  assert.equal(out.cartAction, 'preview_only');
  assert.match(out.cartNote, /needs_a_tap/);
});

test('a basket with nothing sellable is not "added"', () => {
  const out = withCartAction({ lines: [line(1, { missingFromCatalog: true })] }, true);
  assert.equal(out.cartAction, 'preview_only');
});

async function seed() {
  for (const [sku, name, weight] of [
    ['TOM-1', 'Desi Tomatoes (Tamatar)', '1kg'],
    ['POT-1', 'Potato (Aloo)', '1kg'],
  ]) {
    await Product.create({ sku, categoryId: 2, name, weight, pricePaise: 4000, stock: 50, owner: null });
  }
}

async function chat(token, messages) {
  return api()
    .post('/api/agent/chat')
    .set(auth(token))
    .send({ messages, context: { address: 'Benz Circle, Vijayawada', paymentMethod: 'cod' } });
}

test('"order" after a recipe fills the cart and leaves nothing to confirm', async () => {
  const customer = await authenticatedUser('customer');
  await seed();

  const recipe = await chat(customer.accessToken, [{ role: 'user', content: 'How to make aloo tamatar ki sabzi' }]);
  assert.equal(recipe.status, 200);
  assert.equal(recipe.body.data.proposedOrder, null, 'a recipe alone adds nothing');

  const history = [
    { role: 'user', content: 'How to make aloo tamatar ki sabzi' },
    { role: 'assistant', content: recipe.body.data.reply },
    { role: 'user', content: 'order missing ingredients' },
  ];
  const order = await chat(customer.accessToken, history);
  assert.equal(order.status, 200, JSON.stringify(order.body));
  const preview = order.body.data.proposedOrder;
  assert.equal(preview.cartAction, 'added_to_cart');
  assert.ok(preview.lines.length > 0);
  assert.equal(preview.proposalId, undefined, 'a carted preview carries nothing to confirm');
  assert.match(order.body.data.reply, /in your cart/i);

  // The very next "yes" must not place an order for the cart's contents.
  const yes = await chat(customer.accessToken, [
    ...history,
    { role: 'assistant', content: order.body.data.reply },
    { role: 'user', content: 'yes' },
  ]);
  assert.equal(yes.status, 200, JSON.stringify(yes.body));
  assert.equal(await Order.countDocuments({}), 0, 'no order may come from a carted preview');
});

test('an order in Hindi letters fills the cart too, with no model', async () => {
  const customer = await authenticatedUser('customer');
  await seed();
  const first = await chat(customer.accessToken, [{ role: 'user', content: 'आलू टमाटर की सब्जी' }]);
  assert.equal(first.status, 200);
  assert.ok(first.body.data.cards?.some((c) => c.type === 'recipe' && c.id === 'potato-tomato-curry'), first.body.data.reply);

  const order = await chat(customer.accessToken, [
    { role: 'user', content: 'आलू टमाटर की सब्जी' },
    { role: 'assistant', content: first.body.data.reply },
    { role: 'user', content: 'ऑर्डर करो' },
  ]);
  assert.equal(order.status, 200, JSON.stringify(order.body));
  assert.equal(order.body.data.proposedOrder?.cartAction, 'added_to_cart', order.body.data.reply);
  assert.equal(await Order.countDocuments({}), 0);
});

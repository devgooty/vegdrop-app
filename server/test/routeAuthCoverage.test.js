'use strict';

/**
 * Every /api route refuses an anonymous caller unless it is named here.
 *
 * Authorization in this codebase is per router and per route — `router.use(
 * requireAuth)` in one file, `requireAuth` in each route's chain in another,
 * a shared guard array in a third. That is fine until someone adds a route to
 * a file whose guard is per-route and forgets it, and nothing fails: the new
 * endpoint simply answers anyone. A reviewer reading the diff sees one route,
 * not the absence of a line it should have had.
 *
 * So this test does not read code. It walks the router the app actually
 * builds, calls every route with no credentials, and requires a 401 from all
 * of them except PUBLIC below. Adding a public route is then a deliberate edit
 * to this list, made in the same diff and seen by the same reviewer.
 *
 * What it does NOT prove: that a signed-in caller can only reach their own
 * data, or that a role check is the right one. Those are the per-feature
 * tests (orderPrivacy, authorization, adminRole …). This is only the floor.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');

const { startTestServer, stopTestServer } = require('./helpers');

/**
 * Routes that answer without a session, and why. A status other than 401 is
 * expected from these (400 for an empty body, 503 for a webhook with no secret
 * configured, 200/404 for public reads) — only being on this list matters.
 */
const PUBLIC = new Set([
  'GET /api/health', // load balancer probe

  // Sign-in and registration: they are how a session is obtained.
  'POST /api/auth/lookup',
  'POST /api/auth/otp/start',
  'POST /api/auth/otp/verify',
  'POST /api/auth/register/start',
  'POST /api/auth/register/verify',
  'POST /api/auth/vendor/register/start',
  'POST /api/auth/vendor/register/verify',
  'POST /api/auth/delivery/register/start',
  'POST /api/auth/delivery/register/verify',
  'POST /api/auth/refresh', // authenticated by the httpOnly cookie, not a bearer
  'POST /api/auth/logout', // idempotent; ends whatever the cookie names
  'POST /api/auth/reverse/start',
  'GET /api/auth/reverse/status', // metered per token
  'POST /api/auth/reverse/complete',
  'POST /api/auth/reverse/scan',
  'POST /api/auth/reverse/pair', // needs the browser's claim token
  'GET /api/auth/reverse/phone-status', // needs the phone token

  // Authenticated by a shared secret or a provider signature, not a session.
  'POST /api/gateway/heartbeat',
  'POST /api/gateway/reverse-otp-sms',
  'POST /api/wallet/webhook',
  'GET /api/whatsapp/webhook',
  'POST /api/whatsapp/webhook',

  // Public storefront reads (optionalAuth): browsing needs no account.
  'GET /api/products/',
  'GET /api/products/:id',
  'GET /api/markets/nearby',
  'GET /api/markets/:id',
  'GET /api/markets/:id/catalog',
  'GET /api/markets/:id/price-history',
  'GET /api/markets/:id/products/:productId/fresh-photo',
  'GET /api/shops/nearby',
  'POST /api/shops/nearby/coverage',
]);

// Express 5 no longer keeps a mount path on its layers, so record each one as
// app.use() is called. Patched before createApp() runs inside startTestServer.
const originalUse = express.application.use;
express.application.use = function use(first, ...rest) {
  const result = originalUse.call(this, first, ...rest);
  if (typeof first === 'string') {
    const stack = this.router.stack;
    for (let i = stack.length - rest.length; i < stack.length; i += 1) {
      if (stack[i]) stack[i].mountPath = first;
    }
  }
  return result;
};

function collectRoutes(stack, prefix, out) {
  for (const layer of stack) {
    if (layer.route) {
      for (const method of Object.keys(layer.route.methods)) {
        out.push(`${method.toUpperCase()} ${prefix}${layer.route.path}`);
      }
    } else if (layer.handle && Array.isArray(layer.handle.stack)) {
      collectRoutes(layer.handle.stack, prefix + (layer.mountPath || ''), out);
    }
  }
}

let app;
test.before(async () => {
  app = await startTestServer();
});
test.after(async () => {
  express.application.use = originalUse;
  await stopTestServer();
});

test('every /api route refuses an anonymous caller unless it is listed as public', async () => {
  const routes = [];
  collectRoutes(app.router.stack, '', routes);
  const apiRoutes = [...new Set(routes.filter((r) => r.split(' ')[1].startsWith('/api/')))];

  // Guard the guard: if route discovery breaks, an empty walk would pass.
  assert.ok(apiRoutes.length > 100, `found only ${apiRoutes.length} routes — discovery is broken`);

  const fakeId = '64b000000000000000000001';
  const open = [];
  for (const route of apiRoutes) {
    if (PUBLIC.has(route)) continue;
    const [method, path] = route.split(' ');
    const res = await request(app)[method.toLowerCase()](path.replace(/:[A-Za-z]+/g, fakeId)).send({});
    if (res.status !== 401) open.push(`${res.status} ${route}`);
  }

  assert.deepEqual(open, [], 'these routes answered without a session; guard them or add them to PUBLIC');
});

test('the public list names only routes that exist', () => {
  // A stale entry is a pre-approved hole for whatever is later added at that path.
  const routes = [];
  collectRoutes(app.router.stack, '', routes);
  const known = new Set(routes);
  const stale = [...PUBLIC].filter((r) => !known.has(r));
  assert.deepEqual(stale, []);
});

test('the dev sign-in bypass is not registered', () => {
  const routes = [];
  collectRoutes(app.router.stack, '', routes);
  assert.ok(!routes.some((r) => r.includes('/dev/login')));
});

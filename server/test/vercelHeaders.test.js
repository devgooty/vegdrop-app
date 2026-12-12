'use strict';

/**
 * The live storefront is served by Vercel, not by Express.
 *
 * `server/app.js` has always sent a Content-Security-Policy with the client,
 * but only when Express itself serves `dist/` — which the deployed site never
 * does: `vercel.json` serves the bundle and rewrites only `/api/*` to Railway.
 * So every protection written for the client (no inline script, no framing,
 * an explicit list of hosts the page may talk to) existed in code and was
 * absent from the site customers actually load.
 *
 * `vercel.json` now carries the same headers. This test is what keeps the two
 * copies one policy: a host added to CLIENT_CSP_DIRECTIVES and not to
 * vercel.json would work locally and be blocked in production (or the reverse,
 * silently widening the live site), and nothing else would notice.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const helmet = require('helmet');

require('./helpers');
const { CLIENT_CSP_DIRECTIVES } = require('../app');

const vercel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'vercel.json'), 'utf8'));

function expectedCsp() {
  // Vercel is always a deployed host, so upgrade-insecure-requests is on —
  // the same thing cspFor() does under config.requireRealServices.
  const middleware = helmet.contentSecurityPolicy({
    useDefaults: true,
    directives: { ...CLIENT_CSP_DIRECTIVES, upgradeInsecureRequests: [] },
  });
  const headers = {};
  middleware({}, { setHeader: (k, v) => { headers[k] = v; } }, () => {});
  return headers['Content-Security-Policy'];
}

function clientRule() {
  const rules = (vercel.headers || []).filter((r) => r.source === '/((?!api/).*)');
  assert.equal(rules.length, 1, 'vercel.json must have exactly one header rule for the client');
  return Object.fromEntries(rules[0].headers.map((h) => [h.key, h.value]));
}

test('vercel.json sends the same CSP the server builds for the client', () => {
  assert.equal(clientRule()['Content-Security-Policy'], expectedCsp());
});

test('vercel.json forbids framing and MIME sniffing on the storefront', () => {
  const h = clientRule();
  assert.equal(h['X-Frame-Options'], 'DENY');
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.match(h['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.match(h['Content-Security-Policy'], /script-src 'self' https:\/\/checkout\.razorpay\.com;/);
});

test('the client header rule does not match API paths', () => {
  // /api/* responses come from Railway with their own, stricter policy.
  // Two CSP headers intersect, so a client policy layered on them would be
  // harmless today and confusing the day someone loosens one of them.
  const re = new RegExp(`^${'/((?!api/).*)'}$`);
  assert.ok(re.test('/'));
  assert.ok(re.test('/assets/index-abc.js'));
  assert.ok(re.test('/apiary'));
  assert.ok(!re.test('/api/health'));
  assert.ok(!re.test('/api/auth/otp/start'));
});

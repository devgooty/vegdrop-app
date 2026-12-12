'use strict';

const crypto = require('crypto');
const config = require('../config/env');
const PushToken = require('../models/PushToken');

/**
 * Order alerts over Firebase Cloud Messaging (HTTP v1).
 *
 * Off unless FCM_SERVICE_ACCOUNT_JSON is set; then every call is a no-op.
 *
 * Every send is BEST EFFORT and never throws to its caller. An alert is a
 * nudge to open the app — the app's own five-second poll is still the source
 * of truth — so a failed push must not fail the order write that triggered it,
 * and callers fire it without awaiting the result where they can.
 *
 * Nothing private goes in a notification: it is shown on a lock screen. An
 * order number and a short status line, never an address, a phone number or
 * a handover code.
 */

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

let cached = null; // { accessToken, expiresAt }
let warned = false;

function enabled() {
  return Boolean(config.push.serviceAccount);
}

const b64url = (input) => Buffer.from(input).toString('base64url');

/** A Google OAuth access token for the service account, cached until near expiry. */
async function accessToken(fetchImpl = globalThis.fetch) {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.accessToken;
  const { clientEmail, privateKey } = config.push.serviceAccount;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(
    JSON.stringify({ iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 })
  );
  const signature = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${claims}`), privateKey).toString('base64url');

  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${signature}`,
    }),
  });
  if (!response.ok) throw new Error(`oauth token ${response.status}`);
  const body = await response.json();
  cached = { accessToken: body.access_token, expiresAt: Date.now() + (body.expires_in || 3600) * 1000 };
  return cached.accessToken;
}

/** Send one message to one token. Deletes the token when FCM says it is dead. */
async function sendToToken(token, { title, body, data }, fetchImpl = globalThis.fetch) {
  const bearer = await accessToken(fetchImpl);
  const { projectId } = config.push.serviceAccount;
  const response = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: {
        token,
        notification: { title, body },
        // FCM data values must be strings.
        data: Object.fromEntries(Object.entries(data || {}).map(([k, v]) => [k, String(v)])),
        android: { priority: 'high', notification: { channel_id: 'orders' } },
      },
    }),
  });
  if (response.ok) return { sent: true };
  // 404 UNREGISTERED / 400 INVALID_ARGUMENT on the token: the app was
  // uninstalled or the token rotated. Keeping it would cost a call per alert.
  if (response.status === 404 || response.status === 400) {
    await PushToken.deleteOne({ token });
    return { sent: false, removed: true };
  }
  throw new Error(`fcm send ${response.status}`);
}

/**
 * Alert every registered device of one user, optionally only in one app —
 * a rider who also shops should get "new delivery job" in the Rider app, not
 * in the customer app.
 */
async function notifyUser(userId, message, { app = null, fetchImpl } = {}) {
  if (!enabled()) {
    if (!warned) {
      warned = true;
      console.info('[push] FCM_SERVICE_ACCOUNT_JSON not set — order alerts are off.');
    }
    return { sent: 0 };
  }
  try {
    const tokens = await PushToken.find({ user: userId, ...(app ? { app } : {}) }).select('token').lean();
    let sent = 0;
    for (const { token } of tokens) {
      try {
        const result = await sendToToken(token, message, fetchImpl);
        if (result.sent) sent += 1;
      } catch (err) {
        console.warn(`[push] send failed: ${err.message}`);
      }
    }
    return { sent };
  } catch (err) {
    console.warn(`[push] notify failed: ${err.message}`);
    return { sent: 0 };
  }
}

/** Fire-and-forget form for order paths: never awaited, never throws. */
function notify(userId, message, options) {
  if (!userId) return;
  notifyUser(userId, message, options).catch(() => {});
}

function resetForTests() {
  cached = null;
  warned = false;
}

module.exports = { enabled, notifyUser, notify, sendToToken, resetForTests };

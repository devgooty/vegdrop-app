'use strict';

/**
 * Environment configuration with fail-fast validation.
 *
 * Design rule: there are NO hardcoded secret fallbacks. In production a missing
 * secret aborts boot. In development/test a random ephemeral secret is generated
 * per process (so tokens simply don't survive a restart) and a loud warning is
 * printed. A committed literal would mean anyone with the source can forge tokens.
 */

const crypto = require('crypto');

// Under test, never read the developer's real .env — it holds live payment
// credentials, and a test run must not be able to reach a payment provider.
if (process.env.NODE_ENV !== 'test') {
  require('dotenv').config();
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

/**
 * Markers every one of these platforms injects into a deployed process.
 *
 * `isProduction` alone is NOT a sufficient guard. NODE_ENV is set by whoever
 * configured the host, which makes it a claim about the environment rather than
 * a fact about it: a service can be serving real traffic with it unset or wrong,
 * and every check keyed on it is then silently inert — including the one right
 * below, which is the last thing that should fail quietly.
 *
 * These markers are injected by the platform itself, so they cannot be
 * forgotten. Being deployed at all is what makes a sign-in bypass dangerous, and
 * that is what they detect. They cost nothing when absent and they do not care
 * what NODE_ENV claims.
 *
 * Exported as `isDeployed` because DEV_LOGIN is not the only thing that must not
 * happen on a real host. `utils/seed.js` keyed its demo accounts, markets and
 * fabricated orders on `isProduction` alone, and this project's own Railway
 * deployment was running without NODE_ENV set — so the guard was inert and the
 * demo seed ran against the live database. Anything whose danger comes from
 * *being deployed* should ask this, not NODE_ENV.
 */
const DEPLOY_MARKERS = ['RAILWAY_ENVIRONMENT', 'RAILWAY_SERVICE_ID', 'VERCEL', 'RENDER', 'FLY_APP_NAME', 'DYNO'];
const deployedMarker = DEPLOY_MARKERS.find((name) => process.env[name]);

/**
 * The condition every "this must not be fake on a real server" guard asks.
 *
 * Read the doctrine above: NODE_ENV is a claim the host makes, a platform marker
 * is a fact about it. So every guard whose danger comes from *being deployed* --
 * required secrets, a real database, a real CORS allow-list, a transport that
 * does not print codes to a log, real payment and payout credentials, and the
 * mock switches below -- keys on this rather than on isProduction alone.
 *
 * Until this existed, all of them were keyed on isProduction, and this
 * project's own Railway host ran with NODE_ENV unset. That is not hypothetical:
 * the same inert-guard bug already put the demo seed into the live database.
 * The worst of the set was payments -- an unconfigured Razorpay on such a host
 * booted happily, minted mock payment intents, and /wallet/topup/verify then
 * credited real balance with no signature check.
 */
const isDeployed = Boolean(deployedMarker);
const requireRealServices = isProduction || isDeployed;

const fatal = [];
const ephemeral = [];

/** Secret that must be strong in production, ephemeral-random elsewhere. */
function secret(name, minLength = 32) {
  const value = process.env[name];

  if (value) {
    if (value.length < minLength) {
      fatal.push(`${name} must be at least ${minLength} characters (got ${value.length}).`);
    }
    return value;
  }

  if (requireRealServices) {
    fatal.push(
      `${name} is required on a deployed host but is not set. ` +
        'An ephemeral random value would reset every session on restart, and for ' +
        'KYC_ENCRYPTION_KEY it would make every stored bank account undecryptable.'
    );
    return undefined;
  }

  ephemeral.push(name);
  return crypto.randomBytes(48).toString('base64url');
}

/** Non-secret value with a safe default. */
function parseServiceAccount(raw) {
  const value = (raw || '').trim();
  if (!value) return null;
  let parsed;
  try {
    parsed = JSON.parse(value.startsWith('{') ? value : Buffer.from(value, 'base64').toString('utf8'));
  } catch {
    throw new Error('[config] FCM_SERVICE_ACCOUNT_JSON is not valid JSON (or base64 of it).');
  }
  const { project_id: projectId, client_email: clientEmail, private_key: privateKey } = parsed;
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('[config] FCM_SERVICE_ACCOUNT_JSON is missing project_id, client_email or private_key.');
  }
  return Object.freeze({ projectId, clientEmail, privateKey });
}

/**
 * "07:00-09:00,17:00-19:00" -> [{ start: 420, end: 540, label: '07:00-09:00' }, ...]
 * in minutes after market-local midnight. Default: two morning and two evening
 * windows, which is when households buy vegetables.
 */
function parseSlotWindows(raw) {
  const value = (raw ?? '07:00-09:00,09:00-11:00,17:00-19:00,19:00-21:00').trim();
  if (value === '' || value.toLowerCase() === 'off') return [];
  const toMinutes = (hhmm) => {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  return value.split(',').map((part) => {
    const [a, b] = part.split('-');
    const start = a == null ? null : toMinutes(a);
    const end = b == null ? null : toMinutes(b);
    if (start == null || end == null || end <= start) {
      throw new Error(`[config] DELIVERY_SLOTS has a malformed window "${part}". Use HH:MM-HH:MM, comma separated, or "off".`);
    }
    return Object.freeze({ start, end, label: `${a.trim()}-${b.trim()}` });
  });
}

function optional(name, fallback) {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function list(name, fallback = []) {
  const raw = process.env[name];
  if (!raw) return fallback;
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

function int(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    fatal.push(`${name} must be an integer (got "${raw}").`);
    return fallback;
  }
  return parsed;
}

// ---------------------------------------------------------------------------

// No localhost fallback on a deployed host. Keyed on isProduction, a Railway
// service with NODE_ENV unset got the default below, which made the fatal check
// that follows pass on a non-empty string and turned "MONGODB_URI is required"
// into a connection error against a database that cannot exist there.
const mongoUri = requireRealServices
  ? process.env.MONGODB_URI
  : optional('MONGODB_URI', 'mongodb://127.0.0.1:27017/vegdrop');

if (requireRealServices && !mongoUri) {
  fatal.push('MONGODB_URI is required on a deployed host but is not set.');
}

// Same shape as mongoUri: a localhost default on a deployed host made the
// length check below pass and the required-setting failure silent.
const corsOrigins = list(
  'CORS_ALLOWED_ORIGINS',
  requireRealServices ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']
);
if (requireRealServices && corsOrigins.length === 0) {
  fatal.push('CORS_ALLOWED_ORIGINS is required on a deployed host (comma-separated absolute origins).');
}

// --- Outbound notifications --------------------------------------------------

const whatsappPhoneNumberId = optional('WHATSAPP_PHONE_NUMBER_ID', '');
const whatsappAccessToken = optional('WHATSAPP_ACCESS_TOKEN', '');
const whatsappTemplateName = optional('WHATSAPP_OTP_TEMPLATE_NAME', '');
const whatsappConfigured = Boolean(whatsappPhoneNumberId && whatsappAccessToken && whatsappTemplateName);

const fast2smsApiKey = optional('FAST2SMS_API_KEY', '');
const fast2smsConfigured = Boolean(fast2smsApiKey);
// Optional: the id of an OTP template made in the Fast2SMS dashboard. When set,
// codes go through POST /dev/otp/send instead of the website-verification-gated
// `otp` route. See services/transports/fast2sms.js.
const fast2smsOtpId = optional('FAST2SMS_OTP_ID', '');

// "SMS Gateway for Android": an Android phone sends the code from its own SIM.
// Credentials are the ones the app shows under "Cloud Server".
const smsGateUsername = optional('SMSGATE_USERNAME', '');
const smsGatePassword = optional('SMSGATE_PASSWORD', '');
const smsGateConfigured = Boolean(smsGateUsername && smsGatePassword);

// --- Inbound verification (reverse OTP) --------------------------------------

/**
 * Reverse OTP verifies a number by RECEIVING a message rather than sending one:
 * the user messages our inbox from their own phone, quoting a code we showed
 * them. Each channel is configured independently, because each is a different
 * way for a message to reach us.
 *
 * WhatsApp needs the inbox number to build the wa.me link, plus the app secret
 * — without the secret the inbound webhook cannot prove a call came from Meta,
 * and an unverified webhook would let anyone assert that any number sent us
 * anything. That is the whole security boundary, so an inbox number without an
 * app secret is not a usable channel and is deliberately reported as off.
 *
 * SMS needs a relay: an Android app holding a SIM, forwarding what it receives
 * to us. Its shared secret is what separates it from the open internet.
 *
 * Neither is fatal in production. Reverse OTP is an alternative to the outbound
 * code, never the only way in, so an unconfigured channel means one fewer button
 * on the sign-in screen — not a service that cannot start. The routes fail closed
 * with a 503 instead.
 */
const whatsappInboxNumber = optional('WHATSAPP_INBOX_NUMBER', '').replace(/\D/g, '');
const whatsappInboundConfigured = Boolean(whatsappInboxNumber && optional('WHATSAPP_APP_SECRET', ''));

const smsGatewayInboxNumber = optional('SMS_GATEWAY_INBOX_NUMBER', '').replace(/\D/g, '');
const smsGatewaySecret = optional('SMS_GATEWAY_SECRET', '');
const smsGatewayConfigured = Boolean(smsGatewayInboxNumber && smsGatewaySecret);
const smsGatewayStaleSeconds = int('SMS_GATEWAY_STALE_SECONDS', 5 * 60);

/**
 * SMTP, for copying a login code to a verified email address.
 *
 * Configured is the switch — there is no separate "enable fan-out" flag, matching
 * NOTIFY_TRANSPORT below, which selects WhatsApp as soon as its credentials
 * exist. A second flag is a second thing to forget.
 *
 * Note what this does NOT change: the phone stays the credential. Email only ever
 * receives a copy of a code already addressed to a phone, and only when that
 * address has been verified through /auth/email/verify — an address a stolen
 * session could set would otherwise be a way to receive every future code.
 */
const smtpHost = optional('SMTP_HOST', '');
const smtpFrom = optional('SMTP_FROM', '');

/**
 * HTTP email providers, tried in order until one delivers.
 *
 * Every one of these is reached over HTTPS rather than SMTP, which is what makes
 * them usable here at all: Railway blocks outbound SMTP on its Hobby and Trial
 * plans, so nodemailer fails with ESOCKET before reaching a credential.
 *
 * The default order puts the daily-resetting allowances first, so the pools that
 * only refill monthly are held back for a day that actually needs them.
 * EMAIL_PROVIDER_ORDER overrides it.
 */
const EMAIL_PROVIDER_KEYS = Object.freeze({
  brevo: 'BREVO_API_KEY',
  sendgrid: 'SENDGRID_API_KEY',
  mailersend: 'MAILERSEND_API_KEY',
  mailtrap: 'MAILTRAP_API_TOKEN',
  plunk: 'PLUNK_API_KEY',
  resend: 'RESEND_API_KEY',
});

const DEFAULT_EMAIL_ORDER = ['brevo', 'sendgrid', 'mailersend', 'mailtrap', 'plunk', 'resend'];

const emailOrder = list('EMAIL_PROVIDER_ORDER', DEFAULT_EMAIL_ORDER)
  .map((name) => name.toLowerCase())
  .filter((name) => {
    if (EMAIL_PROVIDER_KEYS[name]) return true;
    fatal.push(
      `EMAIL_PROVIDER_ORDER contains unknown provider "${name}". Known: ${Object.keys(EMAIL_PROVIDER_KEYS).join(', ')}.`
    );
    return false;
  });

/** Only providers that actually carry a key, in the resolved order. */
const emailProviders = emailOrder
  .map((name) => ({ name, apiKey: optional(EMAIL_PROVIDER_KEYS[name], '') }))
  .filter((p) => p.apiKey.length > 0);

/**
 * Falls back through the older single-provider names so an existing deployment
 * does not need its sender re-entered.
 *
 * Trimmed, and checked for an `@` rather than merely for being set. A value of
 * whitespace is truthy, passes a presence check, and then arrives at the
 * provider as an empty sender — which surfaces four layers away as a generic
 * "could not deliver", with the actual cause only visible in a provider's own
 * error text. Whitespace is exactly what a dashboard that mangles quotes around
 * `Name <addr@host>` leaves behind, so it is worth naming here.
 */
const emailFrom = (optional('EMAIL_FROM', '') || optional('RESEND_FROM', '') || smtpFrom).trim();

const emailConfigured = Boolean(emailFrom && (emailProviders.length > 0 || smtpHost));

if (emailProviders.length > 0 && !emailFrom.includes('@')) {
  fatal.push(
    emailFrom
      ? `EMAIL_FROM does not contain an email address (got "${emailFrom}"). Use either "no-reply@example.com" or "VegDrop <no-reply@example.com>".`
      : 'An email provider API key is set but EMAIL_FROM is empty. Set it to a sender the provider has verified, e.g. "VegDrop <no-reply@example.com>". A dashboard that strips quotes can leave this blank — check the stored value, not just that the variable exists.'
  );
}

if (smtpHost && !smtpFrom && emailProviders.length === 0) {
  fatal.push('SMTP_HOST is set but SMTP_FROM is not. Most relays reject a message with no envelope sender.');
}

/**
 * console  — dev stub, prints codes to stdout
 * whatsapp — official WhatsApp Cloud API (approved template, paid per message)
 * smsgate  — SMS Gateway for Android: an Android phone sends the code from its
 *            own SIM. A stopgap — see services/transports/smsGate.js for why.
 * fast2sms — Fast2SMS `otp` route, plain SMS to Indian numbers (no template
 *            approval or DLT needed; Fast2SMS fixes the wording)
 *
 * An unofficial WhatsApp Web client used to be a third option. It was removed:
 * sign-in here is passwordless, so the OTP transport IS the authentication
 * system, and resting that on a client that violates WhatsApp's Terms of
 * Service means a ban locks every user out at once with no way back in. That
 * is not a risk a payments app gets to take to save on message fees.
 */
const VALID_TRANSPORTS = ['console', 'whatsapp', 'fast2sms', 'smsgate'];

/**
 * Which transport delivers codes to phone numbers.
 *
 * Defaults to whatsapp once its credentials exist, else fast2sms once its key
 * does, so configuring a provider is enough to switch over — no second flag to
 * remember. With BOTH configured WhatsApp wins; set NOTIFY_TRANSPORT=fast2sms to
 * choose the other. `console` is a development stub that prints codes to stdout
 * and is refused in production below.
 */
const notifyTransport = optional(
  'NOTIFY_TRANSPORT',
  whatsappConfigured
    ? 'whatsapp'
    : fast2smsConfigured
      ? 'fast2sms'
      : smsGateConfigured
        ? 'smsgate'
        : 'console'
);

if (!VALID_TRANSPORTS.includes(notifyTransport)) {
  fatal.push(`NOTIFY_TRANSPORT must be one of ${VALID_TRANSPORTS.join(', ')} (got "${notifyTransport}").`);
}

if (notifyTransport === 'whatsapp' && !whatsappConfigured) {
  fatal.push(
    'NOTIFY_TRANSPORT=whatsapp requires WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN and WHATSAPP_OTP_TEMPLATE_NAME.'
  );
}

if (notifyTransport === 'fast2sms' && !fast2smsConfigured) {
  fatal.push('NOTIFY_TRANSPORT=fast2sms requires FAST2SMS_API_KEY.');
}

if (notifyTransport === 'smsgate' && !smsGateConfigured) {
  fatal.push('NOTIFY_TRANSPORT=smsgate requires SMSGATE_USERNAME and SMSGATE_PASSWORD.');
}

try {
  // eslint-disable-next-line no-new
  new URL(optional('SMSGATE_URL', 'https://api.sms-gate.app/3rdparty/v1'));
} catch {
  fatal.push(`SMSGATE_URL must be an absolute URL (got "${process.env.SMSGATE_URL}").`);
}

/**
 * Send the outbound code FIRST, with reverse OTP as the fallback.
 *
 * Until now, turning reverse OTP on meant outbound codes were never attempted at
 * all — the reason was unreliable WhatsApp templates. That is wrong for a cheap
 * SMS transport: someone who sets NOTIFY_TRANSPORT=fast2sms wants texts sent, and
 * would otherwise find the transport silently unused whenever a reverse-OTP
 * channel was also configured.
 *
 * With this on, /auth/otp/start and /register/start try the transport; the
 * sign-in screen shows the code box, and offers reverse OTP when the send failed
 * or the user did not receive the code. Defaults on for fast2sms and smsgate, off for
 * everything else, so an existing WhatsApp + reverse-OTP deployment behaves
 * exactly as before until it opts in with OTP_OUTBOUND_FIRST=true.
 */
const outboundFirst =
  optional('OTP_OUTBOUND_FIRST', ['fast2sms', 'smsgate'].includes(notifyTransport) ? 'true' : 'false').toLowerCase() ===
  'true';

// Shipping the console stub to production means verification codes are written
// to server logs instead of being delivered. Fail at boot, not at first send.
if (requireRealServices && notifyTransport === 'console') {
  fatal.push(
    'A real notification transport is required in production. Configure WhatsApp (WHATSAPP_*), Fast2SMS (FAST2SMS_API_KEY) or SMS Gateway (SMSGATE_*), or implement another transport in server/services/notify.js.'
  );
}

/**
 * Dev-only sign-in that skips the OTP entirely.
 *
 * `GET /api/auth/dev/login?phone=...` mints a session for a seeded account with
 * nothing proved. That is account takeover by URL, so it is guarded twice rather
 * than once: it is opt-in per process via DEV_LOGIN, and setting DEV_LOGIN in
 * production is a boot-time FATAL rather than a warning that scrolls past.
 * Anyone who ships it gets a dead deploy instead of an open door.
 *
 * The second guard is the one that matters. `!isProduction` alone would be a
 * single missing NODE_ENV away from serving the endpoint for real, and this
 * codebase has already removed one auth bypass that needed nothing but the
 * client being offline (see the apiClient.js note in CLAUDE.md). A flag that has
 * to be set on purpose, plus a refusal to boot where it would do damage, is what
 * keeps "convenient locally" from becoming "reachable in production".
 *
 * Set by server/scripts/dev-with-memory-db.js, a throwaway in-memory demo
 * harness that is never a deployment target. `npm run server` does NOT set it.
 */
const devLoginRequested = process.env.DEV_LOGIN === '1';

if (devLoginRequested && (isProduction || deployedMarker)) {
  fatal.push(
    `DEV_LOGIN must never be set on a deployed host (${isProduction ? 'NODE_ENV=production' : `${deployedMarker} is set`}). ` +
      'It serves an endpoint that mints a session for any account without verification.'
  );
}

const devLoginEnabled = devLoginRequested && !requireRealServices;

/**
 * Which commit is running, so "did my push actually deploy?" has an answer.
 *
 * Every host that builds from git injects the SHA under its own name, and none
 * of them agree on it — so this reads the union rather than picking one, and
 * `APP_REVISION` is there for a host that injects nothing (a hand-built Docker
 * image can pass it in at build time).
 *
 * The local fallback reads .git/HEAD directly rather than shelling out to git:
 * a deployed container usually has neither the binary nor the repository, and
 * spawning a process during config load — which happens before anything else,
 * on every boot — is a cost paid forever for a string that is only useful in
 * development. Any failure yields null; not knowing the revision must never
 * stop the process booting.
 *
 * Only the short SHA is published (see /api/health). It identifies a build to
 * whoever already has the repository and says nothing to whoever does not.
 */
function readRevision() {
  const injected =
    process.env.APP_REVISION ||
    process.env.RAILWAY_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.SOURCE_VERSION ||
    process.env.HEROKU_SLUG_COMMIT ||
    process.env.GIT_COMMIT;
  if (injected) return injected.trim().slice(0, 12) || null;

  try {
    const fs = require('node:fs');
    const path = require('node:path');
    const gitDir = path.resolve(__dirname, '..', '..', '.git');
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    // Detached HEAD holds the SHA itself; otherwise it names a ref to follow.
    const ref = head.startsWith('ref: ') ? head.slice(5) : null;
    const sha = ref ? fs.readFileSync(path.join(gitDir, ref), 'utf8').trim() : head;
    return /^[0-9a-f]{40}$/.test(sha) ? sha.slice(0, 12) : null;
  } catch {
    return null;
  }
}

const revision = readRevision();

/**
 * When this process started, so a health check can distinguish "the deploy
 * rolled out" from "the same container has been up since yesterday". A SHA
 * alone cannot: a redeploy of an unchanged commit reports the same string.
 */
const startedAt = Date.now();

/**
 * Scheduled ("standing") orders, locked off at the owner's request.
 *
 * Locked by DEFAULT and opened by setting SCHEDULED_ORDERS_UNLOCK=1, rather than
 * the other way round: a feature that is off until someone deliberately turns it
 * on cannot be re-enabled by a config file going missing.
 *
 * This is the ONLY switch. The customer UI hides the tab, but hiding a tab is
 * not a lock — `services/scheduler.js` places standing orders from the sweeper
 * with no UI involved at all, so a client-only lock would keep charging people
 * on a schedule while removing the only screen that can pause or cancel it.
 * Server-side, the lock therefore does two things: refuses to create new
 * schedules, and stops due ones from running.
 *
 * It does NOT delete or pause the stored ScheduledOrder rows. Unlocking restores
 * exactly what was there, and a paused-then-resumed schedule recomputes its own
 * nextRunAt (see the PATCH handler), so nothing fires retroactively for the
 * period it was locked.
 */
const scheduledOrdersLocked = process.env.SCHEDULED_ORDERS_UNLOCK !== '1';

const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
const razorpayConfigured = Boolean(razorpayKeyId && razorpayKeySecret);

// A real key id starts with rzp_live_ / rzp_test_. Refuse obvious placeholders in prod.
if (requireRealServices && (!razorpayConfigured || !/^rzp_(live|test)_/.test(razorpayKeyId))) {
  fatal.push('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET must be real credentials on a deployed host. Payments cannot run in mock mode.');
}

/**
 * The webhook secret, which is a THIRD credential — not the key secret above.
 * Razorpay signs webhook bodies with a value you choose in their dashboard when
 * you register the endpoint, and verifying with the key secret simply never
 * matches.
 *
 * WARNED ABOUT, NOT FATAL — and the distinction is the same one RAZORPAYX_*
 * settled earlier in this file's history.
 *
 * Every boot-time failure above gates something that is actively WRONG without
 * it: no CORS origins and the client cannot reach the API, no JWT secret and
 * auth is broken, mock Razorpay and payments are theatre. Missing this one
 * leaves the app behaving exactly as it did before the webhook existed —
 * `/topup/verify` still credits, and routes/wallet.js answers the webhook with
 * a 503 and a loud log rather than trusting an unverifiable body. That is a
 * missing recovery path, not a broken system, and refusing to start the whole
 * app over it would take checkout down to protect a fallback.
 *
 * It still matters: without it, a tab closed in the seconds after paying means
 * the money was captured and never credited, with nothing to reconcile it. The
 * warning below is deliberately blunt about that.
 */
const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

/**
 * Vendor KYC.
 *
 * Bank account numbers are encrypted at rest. The key is separate from the JWT
 * secrets on purpose: rotating a signing secret should not force a re-encrypt
 * of every KYC record, and a leaked token secret must not also decrypt them.
 */
const kycEncryptionKey = secret('KYC_ENCRYPTION_KEY');

/**
 * Payouts (RazorpayX) are a DIFFERENT product from Razorpay Payments above and
 * carry their own credentials. Payments-only credentials cannot move money out,
 * so the vendor penny drop needs these before it can run for real.
 *
 * Deliberately NOT a boot-time fatal check, unlike RAZORPAY_* above. Customer
 * checkout needs Payments on every boot; vendor KYC payouts are a narrower
 * feature that only matters once a shopkeeper actually applies. Refusing to
 * start the whole app — checkout included — over a product a customer will
 * never touch was too broad a blast radius for one feature's dependency.
 * services/payouts.js refuses the request at the point of use instead: it
 * still never runs the mock provider in production, it just fails on the one
 * call that needs it rather than on every boot.
 */
const payoutKeyId = process.env.RAZORPAYX_KEY_ID || '';
const payoutKeySecret = process.env.RAZORPAYX_KEY_SECRET || '';
const payoutAccountNumber = process.env.RAZORPAYX_ACCOUNT_NUMBER || '';
const payoutConfigured = Boolean(payoutKeyId && payoutKeySecret && payoutAccountNumber);

/**
 * Cloudinary hosts every user-uploaded image (stall produce, shop listings,
 * delivery proof). Not a boot-time fatal: checkout and sign-in work without it;
 * upload routes refuse with MEDIA_UNCONFIGURED when unset in production.
 */
const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY || '';
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET || '';
const cloudinaryConfigured = Boolean(
  cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret
);

/**
 * Cooking assistant (optional). Not boot-fatal — chat falls back to a local
 * recipe matcher when unset. OpenAI is used only when a key is present.
 */
const agentApiKey = process.env.OPENAI_API_KEY || '';
const agentModel = process.env.AGENT_MODEL || 'gpt-4o-mini';
const agentConfigured = Boolean(agentApiKey);

/**
 * The stall cascade's clocks, resolved before the config object so the ceiling
 * can be derived from the rounds it has to contain.
 *
 * `sourcingWindowSeconds` used to BE the sourcing clock. It is now only a
 * backstop, and a backstop shorter than one round would fire mid-cascade and
 * hop an order that nobody had finished considering — so the configured value
 * is a floor, not the answer. The `+1` round is the open pool, which gets a
 * window of its own after the ranked rounds are spent.
 */
const stallOfferWindowSeconds = int('MARKET_STALL_OFFER_WINDOW_SECONDS', 120);
const maxStallRounds = int('MARKET_MAX_STALL_ROUNDS', 3);
const sourcingCeilingSeconds = Math.max(
  int('MARKET_SOURCING_WINDOW_SECONDS', 90),
  (maxStallRounds + 1) * stallOfferWindowSeconds + 60
);

const config = Object.freeze({
  NODE_ENV,
  isProduction,
  /** True on production OR any host a deploy platform marker identifies. */
  requireRealServices,
  isTest,
  isDevelopment: !isProduction && !isTest,
  isDeployed,
  deployedMarker: deployedMarker || null,
  revision,
  startedAt,
  devLoginEnabled,
  scheduledOrdersLocked,

  port: int('PORT', 5000),
  // Every deployed host here sits behind one proxy. Keyed on isProduction, a
  // host with NODE_ENV unset did not trust it, so req.ip was the proxy's address
  // for every caller: each per-IP and per-caller rate limiter became one bucket
  // shared by the whole user base, and one noisy client throttled everyone.
  trustProxy: optional('TRUST_PROXY', requireRealServices ? '1' : ''),

  mongoUri,

  corsOrigins,

  jwt: Object.freeze({
    accessSecret: secret('JWT_ACCESS_SECRET'),
    refreshSecret: secret('JWT_REFRESH_SECRET'),
    accessTtlSeconds: int('JWT_ACCESS_TTL_SECONDS', 15 * 60), // 15 minutes
    refreshTtlSeconds: int('JWT_REFRESH_TTL_SECONDS', 30 * 24 * 60 * 60), // 30 days
    issuer: optional('JWT_ISSUER', 'vegdrop'),
    audience: optional('JWT_AUDIENCE', 'vegdrop-app'),
  }),

  // Pepper is mixed into OTP hashes so a database leak alone does not reveal codes.
  // There is no `channel` setting: a code is the only credential, so it always
  // goes to the phone. Addressing it to an email would be a second way in.
  otp: Object.freeze({
    pepper: secret('OTP_PEPPER'),
    length: 6,
    ttlSeconds: int('OTP_TTL_SECONDS', 5 * 60),
    maxAttempts: int('OTP_MAX_ATTEMPTS', 5),
    resendCooldownSeconds: int('OTP_RESEND_COOLDOWN_SECONDS', 30),
    // See the note above `outboundFirst`: try the transport before offering reverse OTP.
    outboundFirst,
  }),

  // No `auth` block: there are no passwords, so there is no password policy and
  // no failed-login lockout. A code is guessable only within one challenge,
  // which caps its own attempts — see services/otp.js and middleware/rateLimit.js.

  notifyTransport,

  /**
   * Which phone transports this host holds credentials for, regardless of which
   * one `NOTIFY_TRANSPORT` names first.
   *
   * `notifyTransport` answers "which do we try first", and used to be read as
   * "which may we ever try" — so a host with WhatsApp fully configured and
   * pinned to fast2sms had no way to deliver anything once Fast2SMS started
   * refusing. `services/notify.js` reads this to build the fallback chain.
   */
  transportCredentials: Object.freeze({
    whatsapp: whatsappConfigured,
    fast2sms: fast2smsConfigured,
    smsgate: smsGateConfigured,
  }),

  smsGate: Object.freeze({
    configured: smsGateConfigured,
    username: smsGateUsername,
    password: smsGatePassword,
    // The project's free cloud relay by default; point at a self-hosted one if run.
    baseUrl: optional('SMSGATE_URL', 'https://api.sms-gate.app/3rdparty/v1'),
    timeoutMs: int('SMSGATE_TIMEOUT_MS', 10000),
  }),

  fast2sms: Object.freeze({
    configured: fast2smsConfigured,
    apiKey: fast2smsApiKey,
    otpId: fast2smsOtpId,
    timeoutMs: int('FAST2SMS_TIMEOUT_MS', 10000),
  }),

  whatsapp: Object.freeze({
    configured: whatsappConfigured,
    phoneNumberId: whatsappPhoneNumberId,
    accessToken: whatsappAccessToken,
    // Pinned rather than "latest": Graph API versions are deprecated on a
    // schedule, and an unannounced bump changes payload validation under you.
    apiVersion: optional('WHATSAPP_API_VERSION', 'v21.0'),
    templateName: whatsappTemplateName,
    templateLocale: optional('WHATSAPP_TEMPLATE_LOCALE', 'en'),
    // Authentication templates normally carry a copy-code button that needs the
    // code repeated as its parameter. Templates without one reject the extra
    // component, so this is switchable.
    includeOtpButton: optional('WHATSAPP_OTP_INCLUDE_BUTTON', 'true') !== 'false',
    buttonSubType: optional('WHATSAPP_OTP_BUTTON_SUBTYPE', 'url'),
    // Numbers are stored as 10 local digits; this is prepended when dialling out.
    defaultCountryCode: optional('WHATSAPP_DEFAULT_COUNTRY_CODE', '91').replace(/\D/g, ''),
    timeoutMs: int('WHATSAPP_TIMEOUT_MS', 10000),
    // Verifies inbound webhook calls actually came from Meta.
    appSecret: optional('WHATSAPP_APP_SECRET', ''),
    webhookVerifyToken: optional('WHATSAPP_WEBHOOK_VERIFY_TOKEN', ''),
  }),

  /**
   * Reverse OTP: the user sends US the code, from the number they are claiming.
   *
   * The TTL is longer than the outbound one (10 min vs 5) because the user has
   * more to do — switch app, send, switch back — and a code that dies mid-hop is
   * a dead end rather than a retry.
   */
  reverseOtp: Object.freeze({
    ttlSeconds: int('REVERSE_OTP_TTL_SECONDS', 10 * 60),
    codeLength: 6,
    /**
     * No 0/O/1/I/L. The user reads this off a screen and it travels through a
     * messaging app, so every ambiguous glyph is a support ticket.
     */
    alphabet: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    whatsapp: Object.freeze({
      configured: whatsappInboundConfigured,
      inboxNumber: whatsappInboxNumber,
    }),
    sms: Object.freeze({
      configured: smsGatewayConfigured,
      inboxNumber: smsGatewayInboxNumber,
      gatewaySecret: smsGatewaySecret,
      /** Heartbeats older than this mark the SMS relay unhealthy on /start. */
      staleSeconds: smsGatewayStaleSeconds,
    }),
  }),

  email: Object.freeze({
    configured: emailConfigured,
    from: emailFrom,
    // In preference order; the chain walks it until one delivers.
    providers: Object.freeze(emailProviders.map((p) => Object.freeze(p))),
    timeoutMs: int('EMAIL_TIMEOUT_MS', 10000),

    /**
     * SMTP settings, nested rather than flattened alongside the fields above.
     *
     * They used to sit in this object directly, which put a second `from` and a
     * second `timeoutMs` in the same literal — and a duplicate key in an object
     * literal is not an error, it silently wins. `from` therefore resolved to
     * SMTP_FROM no matter what EMAIL_FROM said, so deleting SMTP_FROM (correct,
     * once SMTP was replaced) emptied the sender and every provider rejected the
     * message with "sender email is missing". Nesting makes the collision
     * impossible rather than merely fixed.
     */
    smtp: Object.freeze({
      host: smtpHost,
      // 587 is STARTTLS (secure=false, upgraded after greeting); 465 is implicit
      // TLS (secure=true). Mismatching the two is the usual cause of a hang.
      port: int('SMTP_PORT', 587),
      secure: optional('SMTP_SECURE', 'false') === 'true',
      user: optional('SMTP_USER', ''),
      pass: optional('SMTP_PASS', ''),
      from: smtpFrom,
      timeoutMs: int('SMTP_TIMEOUT_MS', 10000),
    }),
  }),

  razorpay: Object.freeze({
    keyId: razorpayKeyId,
    keySecret: razorpayKeySecret,
    webhookSecret: razorpayWebhookSecret,
    configured: razorpayConfigured,
    // Mock order creation is a development affordance only; prod is blocked above.
    allowMock: !requireRealServices && !razorpayConfigured,
  }),

  kyc: Object.freeze({
    encryptionKey: kycEncryptionKey,
    // Penny drop lands a random sub-rupee amount so the vendor must read their
    // own statement to pass. A fixed ₹1 would let anyone click "yes I got it".
    minPennyPaise: int('KYC_PENNY_MIN_PAISE', 1),
    maxPennyPaise: int('KYC_PENNY_MAX_PAISE', 100),
    pennyMaxAttempts: int('KYC_PENNY_MAX_ATTEMPTS', 5),
    pennyTtlSeconds: int('KYC_PENNY_TTL_SECONDS', 7 * 24 * 60 * 60),
  }),

  payouts: Object.freeze({
    keyId: payoutKeyId,
    keySecret: payoutKeySecret,
    accountNumber: payoutAccountNumber,
    configured: payoutConfigured,
    // Simulated transfers are a development affordance only; prod is blocked above.
    allowMock: !requireRealServices && !payoutConfigured,
  }),

  cloudinary: Object.freeze({
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
    configured: cloudinaryConfigured,
    // Dev/test without credentials still exercise upload routes; production never
    // pretends an image was stored when it was not.
    allowMock: !requireRealServices && !cloudinaryConfigured,
  }),

  agent: Object.freeze({
    apiKey: agentApiKey,
    model: agentModel,
    configured: agentConfigured,
  }),

  /**
   * Handover codes: the shopkeeper's code a rider types to collect, and the
   * customer's code a rider types at the door. See services/handover.js.
   *
   * Frozen at load like everything here, so a test wanting a different cap
   * sets HANDOVER_MAX_ATTEMPTS at the top of its own file, before `./helpers`.
   */
  handover: Object.freeze({
    /**
     * Wrong guesses one code survives before it locks. Matches `otp.maxAttempts`
     * deliberately: against a million-code keyspace, five is five-in-a-million,
     * and a rider mistyping in front of a real person needs a few goes.
     */
    maxAttempts: int('HANDOVER_MAX_ATTEMPTS', 5),
  }),

  /**
   * Market sourcing and rider dispatch.
   *
   * An order placed against a market is offered to every open stall in it, and
   * only becomes real once every line has a taker. These knobs govern how long
   * that takes and how far it is allowed to travel looking for one.
   */
  marketplace: Object.freeze({
    /**
     * How long ONE round of stall offers stays live. This is the real sourcing
     * clock — the window a shopkeeper actually has to look at their phone and
     * answer. Stalls with auto-accept answer in milliseconds and never use it.
     */
    stallOfferWindowSeconds,
    /**
     * Rounds of ranked offers before a market falls back to its open pool.
     *
     * Each round costs a full window, so this bounds how long one market can
     * hold an order: rounds x window, then one more window in the pool.
     */
    maxStallRounds,
    /**
     * Most stalls one order may be split across.
     *
     * Not a correctness limit — a cap on the rider's walk. Six stalls for one
     * order is a long collection round and a lot of ways for it to go wrong.
     */
    maxStallsPerOrder: int('MARKET_MAX_STALLS_PER_ORDER', 4),
    /**
     * How long the customer has to answer "3 of your 5 items are available".
     *
     * Silence is taken as "send what you have" — they have already waited
     * through a full sourcing attempt, and cancelling on them would turn a
     * mostly-successful order into nothing at all.
     */
    partialDecisionWindowSeconds: int('MARKET_PARTIAL_DECISION_WINDOW_SECONDS', 300),
    /**
     * Absolute ceiling on one market, as a backstop only.
     *
     * `stallOffer.expiresAt` drives the cascade; this exists so an order can
     * never be stranded if round bookkeeping goes wrong, and because the
     * sweeper already indexes it. Derived from the round budget above and
     * floored by MARKET_SOURCING_WINDOW_SECONDS, so it can never be shorter
     * than the cascade it is supposed to outlive.
     */
    sourcingWindowSeconds: sourcingCeilingSeconds,
    // Total markets an order may be offered to, including the first. Each hop
    // costs the customer another full window, so this is deliberately small.
    maxSourcingAttempts: int('MARKET_MAX_SOURCING_ATTEMPTS', 3),
    // How far from the customer we will look for a market to hop to.
    searchRadiusMeters: int('MARKET_SEARCH_RADIUS_METERS', 15000),
    /**
     * Ceiling on what a hop may cost us, in basis points of the locked subtotal.
     *
     * The customer's total is fixed at checkout, so a more expensive second
     * market comes out of margin. 10000 bps = 100% = "same price or cheaper
     * only", which is the safe default. Raise it to let an order travel to a
     * dearer market at a known, bounded loss.
     */
    hopPriceToleranceBps: int('MARKET_HOP_PRICE_TOLERANCE_BPS', 10000),

    // How often the background job expires sourcing windows and rider offers.
    sweeperIntervalSeconds: int('MARKET_SWEEPER_INTERVAL_SECONDS', 5),

    /**
     * When the rider is called.
     *
     * `packing` sends them while the stalls are still bagging, so they arrive as
     * the last bag is tied. `ready` waits until everything is packed — slower,
     * but it never has a rider standing around.
     */
    riderDispatchOn: optional('RIDER_DISPATCH_ON', 'packing') === 'ready' ? 'ready' : 'packing',
    // How long one rider has to answer before the offer moves to the next nearest.
    riderOfferTimeoutSeconds: int('RIDER_OFFER_TIMEOUT_SECONDS', 25),
    // After this many refused or expired offers the order goes to an open pool
    // any rider can claim, rather than cascading for ever.
    riderMaxOffers: int('RIDER_MAX_OFFERS', 4),
    riderSearchRadiusMeters: int('RIDER_SEARCH_RADIUS_METERS', 8000),
    // A rider whose last ping is older than this is treated as gone, whatever
    // their duty status says — a killed app never gets to say goodbye.
    riderStaleLocationSeconds: int('RIDER_STALE_LOCATION_SECONDS', 120),

    /**
     * An independent shop order has no accept/decline screen — the nearest
     * rider is handed the job directly rather than asked. This is how long
     * they have to actually show up before it moves to the next nearest, so
     * it needs to be long enough to walk or ride to a shop, not just glance at
     * a phone — a lot longer than `riderOfferTimeoutSeconds`, which only times
     * a tap.
     */
    shopRiderAssignTimeoutSeconds: int('SHOP_RIDER_ASSIGN_TIMEOUT_SECONDS', 300),

    /**
     * How far counts as "nearby" for the shopkeeper dashboard's ambient rider
     * indicator — a courtesy heads-up, not a dispatch decision, so it is a
     * shorter radius than `riderSearchRadiusMeters`.
     */
    nearbyRiderRadiusMeters: int('NEARBY_RIDER_RADIUS_METERS', 5000),
  }),

  /**
   * Paying the stalls.
   *
   * Nothing reaches a shopkeeper until the customer has the goods. What they
   * are owed is recorded at delivery and held, then released into their wallet
   * automatically. The hold is the window in which a delivery can still go
   * wrong — a complaint, a refund, a chargeback — and money already paid out is
   * far harder to claw back than money not yet released.
   */
  /**
   * Storefront rules an operator sets per deployment. Each one is OFF at zero,
   * so a host that never sets them behaves exactly as before.
   *
   * - minOrderPaise: the smallest basket (items only, before the delivery fee)
   *   checkout will accept. Below it a rider's trip costs more than the order.
   * - referralRewardPaise: wallet credit to BOTH people once the new customer's
   *   first order is delivered. Platform money, so it is never on by default.
   */
  commerce: Object.freeze({
    minOrderPaise: int('MIN_ORDER_PAISE', 0),
    referralRewardPaise: int('REFERRAL_REWARD_PAISE', 0),
  }),

  /**
   * Scheduled delivery windows, in market-local time (see marketDay below).
   *
   * DELIVERY_SLOTS is a comma list of HH:MM-HH:MM windows; `off` turns slot
   * booking off and every order is "as soon as possible", as it always was.
   * A malformed list is a boot failure rather than a silently empty one: an
   * operator who typed slots meant to offer them.
   *
   * - bookingLeadMinutes: the earliest a window can be booked — time for the
   *   stalls to pack. A window starting sooner than this is not offered.
   * - dispatchLeadMinutes: how long before the window opens a rider is asked
   *   for. Until then services/dispatch.js leaves a slotted order alone, and
   *   the sweeper's retry picks it up when it is due.
   */
  /**
   * Firebase Cloud Messaging, for order alerts on the Android apps.
   *
   * FCM_SERVICE_ACCOUNT_JSON is a Firebase service-account key — the JSON file
   * itself, or its base64 — from Firebase console > Project settings > Service
   * accounts. Unset means push is off: services/push.js sends nothing and says
   * so once at boot. Not a requireRealServices failure, deliberately: alerts
   * help, but a missing one must never stop sign-in or checkout from serving.
   */
  push: Object.freeze({
    serviceAccount: parseServiceAccount(process.env.FCM_SERVICE_ACCOUNT_JSON),
  }),

  deliverySlots: Object.freeze({
    windows: Object.freeze(parseSlotWindows(process.env.DELIVERY_SLOTS)),
    bookingLeadMinutes: int('DELIVERY_SLOT_BOOKING_LEAD_MINUTES', 90),
    dispatchLeadMinutes: int('DELIVERY_SLOT_DISPATCH_LEAD_MINUTES', 45),
    daysAhead: int('DELIVERY_SLOT_DAYS_AHEAD', 2),
  }),

  settlement: Object.freeze({
    holdHours: int('STALL_SETTLEMENT_HOLD_HOURS', 24),

    /**
     * The floor for taking the money early, before the hold expires.
     *
     * Each payout is a ledger write and, eventually, a bank transfer that costs
     * something to make. A floor stops a stall draining ₹20 at a time all day.
     * Default ₹200.
     */
    minEarlyPayoutPaise: int('STALL_MIN_EARLY_PAYOUT_PAISE', 20000),

    /**
     * Platform commission, in basis points of the stall's gross.
     *
     * Zero by default: the customer pays the market price and the stall is owed
     * the market price, so introducing a cut is a business decision, not
     * something that should arrive silently with a deploy. 250 = 2.5%.
     */
    commissionBps: int('STALL_COMMISSION_BPS', 0),
  }),

  /**
   * Photographs of the actual produce, taken by the stall holding it.
   *
   * Bytes live on Cloudinary; Mongo keeps only the URL. The cap still applies
   * to the upload body — the client downscales first, but cannot be trusted.
   */
  freshPhoto: Object.freeze({
    /** Decoded bytes. ~120 KB is a legible 800px photo at JPEG quality 0.6. */
    maxBytes: int('MARKET_FRESH_PHOTO_MAX_BYTES', 120_000),

    /**
     * How long a photo counts as "today's".
     *
     * Deliberately shorter than the retention below: a stale photo stops being
     * shown to customers long before it is deleted, so a shopkeeper who
     * re-photographs on day three overwrites their row rather than creating a
     * second one. Showing a four-day-old photograph as evidence of freshness
     * would be worse than showing the stock image.
     */
    freshForHours: int('MARKET_FRESH_PHOTO_FRESH_HOURS', 24),

    /** When the TTL index removes it. See models/StallPhoto.js. */
    retentionDays: int('MARKET_FRESH_PHOTO_RETENTION_DAYS', 7),
  }),

  /**
   * What counts as one trading day. See utils/marketDay.js for why this is an
   * offset and not the server's own clock.
   */
  marketDay: Object.freeze({
    /** +05:30, IST. India observes no daylight saving, so this is exact. */
    timezoneOffsetMinutes: int('MARKET_DAY_TZ_OFFSET_MINUTES', 330),
  }),

  /**
   * Limits on a walked market boundary. See services/geoFence.js.
   *
   * The area bounds are the load-bearing pair. Without a floor, an owner who
   * taps "finish" after three steps gets a boundary the size of a table, and
   * every shopkeeper is then refused for standing outside it. Without a
   * ceiling, one node taken at the wrong end of the city silently stretches the
   * fence over a whole district and the check stops meaning anything.
   */
  marketBoundary: Object.freeze({
    /** A polygon needs three corners. Below that there is no enclosed area. */
    minNodes: 3,

    /**
     * Enough to trace a large market kerb by kerb, and low enough that the
     * O(n²) self-intersection scan stays trivial.
     */
    maxNodes: int('MARKET_BOUNDARY_MAX_NODES', 200),

    /**
     * A node taken with worse precision than this is refused at capture.
     *
     * Distinct from the presence ceiling below and deliberately tighter: this
     * number is baked into the fence permanently, whereas a presence fix is
     * judged once. A sloppy corner is wrong for every shopkeeper who ever
     * applies.
     */
    maxNodeAccuracyMeters: int('MARKET_BOUNDARY_MAX_NODE_ACCURACY_M', 40),

    /** ~10 m square. Smaller than any real market, larger than GPS jitter. */
    minAreaSqMeters: int('MARKET_BOUNDARY_MIN_AREA_SQM', 100),

    /** 2 km². Larger than India's biggest wholesale markets, by some margin. */
    maxAreaSqMeters: int('MARKET_BOUNDARY_MAX_AREA_SQM', 2_000_000),
  }),

  /**
   * How a claim of "I am standing in this market" is judged.
   * See the honesty note in services/geoFence.js on what this can prove.
   */
  presence: Object.freeze({
    /**
     * Worst fix precision still accepted. A consumer phone under a market roof
     * commonly reports 30-60 m; beyond 100 m the reading cannot distinguish a
     * market from the street behind it, which is the whole question.
     */
    maxAccuracyMeters: int('PRESENCE_MAX_ACCURACY_M', 100),

    /**
     * How old a fix may be. Short on purpose: the client is required to take a
     * live reading, and a generous window here would let a phone replay one
     * taken at the market hours earlier.
     */
    maxFixAgeSeconds: int('PRESENCE_MAX_FIX_AGE_S', 120),

    /** Slack outside the polygon, widened further by the fix's own error. */
    boundaryToleranceMeters: int('PRESENCE_BOUNDARY_TOLERANCE_M', 75),

    /**
     * Used for markets with no walked boundary, which is every market created
     * before this feature. Generous, because a single centre point says nothing
     * about a market's extent and refusing those applicants would be punishing
     * them for when their market was registered.
     */
    fallbackRadiusMeters: int('PRESENCE_FALLBACK_RADIUS_M', 300),
  }),

  cookies: Object.freeze({
    refreshName: 'vb_rt',
    // The refresh cookie holds the session. Keyed on isProduction, a deployed
    // host with NODE_ENV unset issued it without Secure, so a browser would send
    // it over plain http. requireRealServices is the guard for "deployed".
    secure: requireRealServices,
    sameSite: 'strict',
    path: '/api/auth',
  }),
});

if (fatal.length > 0) {
  const message = ['Invalid environment configuration:', ...fatal.map((e) => `  - ${e}`)].join('\n');
  throw new Error(message);
}

if (ephemeral.length > 0 && !isTest) {
  console.warn(
    `[config] ${ephemeral.join(', ')} not set — generated ephemeral secret(s) for this process.\n` +
    '[config] Sessions will not survive a restart. Set real values in .env before deploying.'
  );
}

/**
 * Collecting money with no way to recover a payment the browser never confirmed.
 *
 * Only worth saying when Razorpay is actually live — in development there is
 * nothing to reconcile, and a warning printed on every local boot is a warning
 * nobody reads.
 */
if (razorpayConfigured && !razorpayWebhookSecret && !isTest) {
  console.warn(
    '[config] RAZORPAY_WEBHOOK_SECRET is not set, so POST /api/wallet/webhook answers 503.\n' +
    '[config] Payments still work, but a customer whose browser closes between paying and\n' +
    '[config] returning will have been charged without being credited, and nothing will fix it.\n' +
    '[config] Register the endpoint in the Razorpay dashboard and set the secret it gives you.'
  );
}

/**
 * An inbox number with no app secret.
 *
 * This looks configured and cannot work. The number is real, the wa.me link
 * opens, the user sends the message — and the webhook rejects every delivery
 * because the signature is the only thing establishing a request came from Meta.
 * Nothing is logged at the point of failure that mentions the missing secret, so
 * the symptom is codes that sit at "waiting for your message" forever with a
 * webhook returning 503 to Meta, which eventually disables the subscription.
 *
 * `whatsappInboundConfigured` already treats this combination as off, so the
 * channel is correctly hidden from the sign-in screen. The warning exists
 * because "I set the inbox number and the button never appeared" is otherwise a
 * silent dead end.
 */
if (whatsappInboxNumber && !whatsappInboundConfigured && !isTest) {
  console.warn(
    '[config] WHATSAPP_INBOX_NUMBER is set but WHATSAPP_APP_SECRET is not, so reverse OTP over\n' +
    '[config] WhatsApp is switched OFF and its button will not appear on the sign-in screen.\n' +
    '[config] Inbound webhooks cannot be authenticated without the secret. Copy it from\n' +
    '[config] App Settings -> Basic -> App Secret in the Meta dashboard.'
  );
}

/**
 * The mirror of the above for the SMS relay, where either half alone is useless:
 * a number nothing forwards from, or a secret guarding an endpoint no number
 * points at.
 */
if (!smsGatewayConfigured && (smsGatewayInboxNumber || smsGatewaySecret) && !isTest) {
  console.warn(
    `[config] Reverse OTP over SMS is switched OFF: ${smsGatewayInboxNumber ? 'SMS_GATEWAY_SECRET' : 'SMS_GATEWAY_INBOX_NUMBER'} is not set.\n` +
    '[config] Both are required — one names the number users message, the other authenticates\n' +
    '[config] the relay that forwards what it receives to POST /api/gateway/reverse-otp-sms.'
  );
}

module.exports = config;

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Talking to the owner

Write back in **short, plain English**. Small sentences. No jargon, no long
paragraphs, no essays. A table or a short list beats prose.

The owner reads English as a second language and writes in Telugu-English, so
a long technical reply does not land however correct it is. Say what broke,
what you changed, and what they have to do — in that order, in as few words as
the facts allow. Keep the detail in the code comments and commit messages,
which is where it belongs; a chat reply is not the place to prove the work was
thorough.

This is about the chat only. It does not shorten comments, commit messages or
this file.

## Project

VegDrop — a React PWA for a hyperlocal grocery delivery service, with an Express + MongoDB backend and Razorpay payments.

## Commands

```bash
npm run dev        # Vite dev server on :3000 (proxies /api/* to :5000)
npm run server     # Express API on :5000
npm run server:dev # same, with --watch
npm test           # server test suite (node --test + mongodb-memory-server)
npm run test:client # client test suite (vitest, src/**/*.test.js)
npm run test:all   # both
npm run build      # production build
```

Both processes must run together (`npm run dev` and `npm run server` in separate terminals).

Run a single test file or case:

```bash
node --test server/test/auth.test.js
```

```bash
node --test --test-name-pattern="refresh rotates" "server/test/**/*.test.js"
```

Tests spin up an in-memory MongoDB **replica set** (required — the wallet ledger and checkout use multi-document transactions). No local mongod needed. `config/env.js` skips `dotenv` when `NODE_ENV=test` specifically so a test run can never pick up real Razorpay credentials and call the live API.

## Configuration

Copy `.env.example` to `.env`. Notes that are easy to get wrong:

- **Never prefix a secret with `VITE_`.** Vite inlines those into the browser bundle. This codebase previously shipped role passwords that way; they were readable in `dist/`.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_PEPPER`, `KYC_ENCRYPTION_KEY` are **required on any deployed host** — the process aborts at boot without them. In local development a random ephemeral secret is generated per run, so sessions reset on restart. "Deployed" here means `config.requireRealServices`, below — not `NODE_ENV=production`.
- **`KYC_ENCRYPTION_KEY` is effectively permanent.** It encrypts bank account numbers at rest; rotating it makes every existing vendor KYC record undecryptable.
- A deployed host additionally requires `CORS_ALLOWED_ORIGINS`, a real `MONGODB_URI`, real Razorpay credentials, a `NOTIFY_TRANSPORT` that is not the console stub, and a MongoDB deployment that supports transactions. Each is a boot-time hard failure, not a warning. (`RAZORPAYX_*` is not a boot failure, but without it `services/payouts.js` resolves to `unavailable` rather than the mock, so the KYC penny drop fails closed instead of pretending to succeed.)
- `RAZORPAYX_*` is a **separate product** from `RAZORPAY_*`. Payments credentials collect money and cannot send it, so the KYC penny drop needs its own set.
- **`DEV_LOGIN=1` serves `GET /api/auth/dev/login?phone=…`, which mints a session with nothing proved.** It is the only sign-in bypass in the codebase and exists so a local demo can be opened in any browser without reading a code out of the console. `server/scripts/dev-with-memory-db.js` sets it; `npm run server` does not.

  It is guarded on **two independent facts, because NODE_ENV is not trustworthy here**. `config.devLoginEnabled` requires the flag AND a non-production `NODE_ENV` AND the absence of any deploy marker (`RAILWAY_ENVIRONMENT`, `VERCEL`, `RENDER`, …); setting the flag alongside either signal is a **boot-time fatal**. The route is not merely disabled when off — it is never registered, so there is no handler to reach.

  The deploy-marker half is not belt-and-braces, it is the load-bearing one. `NODE_ENV` is set by whoever configured the host, so it is a claim about the environment rather than a fact about it — a deployment can be serving real traffic with it unset or wrong, and every guard keyed only on `isProduction` is then silently inert. The platform markers are injected by the platform itself and cannot be forgotten, so *being deployed* is what this check actually tests.

- **`config.requireRealServices` is the condition every "this must not be fake on a real server" guard asks**, and it is `isProduction || isDeployed`. DEV_LOGIN was once the only rule that asked the marker question; every other one keyed on `isProduction` alone and was therefore inert on this project's own Railway host, which ran with `NODE_ENV` unset. It now governs: the required secrets, `MONGODB_URI`, `CORS_ALLOWED_ORIGINS`, the console notification transport, real Razorpay credentials, the `allowMock` switches for payments/payouts/Cloudinary, refusing to serve without a database, suppressing stack traces, HSTS, and `routes/wallet.js` refusing a mock payment intent.

  That last one was the worst of the set and is worth stating plainly, because it is the shape the next such bug will take: on a deployed host with `NODE_ENV` unset and Razorpay unconfigured, boot succeeded, `POST /wallet/topup/create` minted a **mock** payment intent, and `/topup/verify` then credited real wallet balance — a mock intent carries no signature to check. Three separate guards were supposed to stop that and all three asked `isProduction`.

  **So: never write a new `isProduction` guard for something whose danger comes from being deployed — ask `requireRealServices`.** `isProduction` is still right for things that genuinely track the NODE_ENV build distinction, and for nothing else.

- **The live API is whatever `vercel.json` rewrites `/api/*` to — read it there, not from memory or from this file.** As of December 2026 that is `https://vegdrop-api-production-e8dcb4f1.up.railway.app`, set in commit `67130c6` ("Point VegDrop storefront to the new Railway API"). It is served by `vegdrop-api` in the Railway project `tender-inspiration` (project id `c68705a8-be3d-4699-9277-031b9d932d44`), on the owner's own account, on a **Trial** plan — confirmed in December 2026 by matching the service's public domain to that URL through the Railway MCP, which can see this account. When the trial runs out the API stops, and because sign-in is passwordless and server-side, every app is locked out at once.

  It moved, and the move is the trap. It used to be `vegdrop-api` in the project `miraculous-inspiration`, and before that the Railway MCP token could see a different account holding a project called `vegbazzar` with a service called `vegbazzar-api`, configured like this app and not serving production. Listing variables on the wrong one returns a plausible, complete-looking set, so "is X configured in production?" can be answered confidently and wrongly without anything failing. It has already happened once — `OPENAI_API_KEY` was read as absent, and a whole round of work was justified on the belief that the model path never ran, when the live service had it set all along. **Before trusting any Railway reading, match the service's public domain to the `vercel.json` destination, and answer questions about production config from the running service — `GET /api/health`, or the person's own dashboard — not from whatever variable list a token happens to reach.**

- **`GET /api/health` reports the running commit**, so a deploy can be confirmed without dashboard access — which matters here, because the Railway MCP token cannot see this service's deployments at all. `config.revision` reads whichever variable the host injects (`RAILWAY_GIT_COMMIT_SHA`, `VERCEL_GIT_COMMIT_SHA`, `RENDER_GIT_COMMIT`, …), falls back to reading `.git/HEAD` for a local checkout, and is `null` when neither exists — a normal state for a hand-built image, not an error. `uptimeSeconds` travels with it because the SHA alone cannot tell a rollout from a container that has been up since yesterday: a redeploy of an unchanged commit reports the same string. Neither feeds the `status` field — a health check answers "can this serve traffic", and taking a service out of rotation over a missing label would be worse than not knowing.

## Architecture

### Six entry apps behind one hash router

`src/AppRouter.jsx` reads `window.location.hash` and mounts one of six apps:

- `src/App.jsx` — customer-facing. Still renders the `developer` and `market_owner` panels inline as tabs, but is no longer the only way to reach them.
- `src/ShopkeeperApp.jsx` — `#/shopkeeper`, role-locked to `shopkeeper`/`developer`.
- `src/DeliveryApp.jsx` — `#/delivery`, role-locked to `delivery`/`developer`.
- `src/DeveloperApp.jsx` — `#/developer`, role-locked to `developer`.
- `src/MarketOwnerApp.jsx` — `#/market-owner`, role-locked to `market_owner`, with its own splash edition. `App.jsx` redirects a `market_owner` here on sign-in.
- `src/AdminApp.jsx` — `#/admin`, role-locked to `admin`/`developer`. Signs in with `appType="admin"` (`APP_ROLE_SCOPE.admin` is `['admin', 'developer']`). Edits global and per-market share policy via `/api/admin/share-policy/*`; it does not join the live-order poll.

Both **market-owner** and **developer** entry apps (when reached through the customer hash) sign in with `appType="customer"`, and that is correct rather than a copy-paste slip: `APP_ROLE_SCOPE.customer` is `['customer', 'market_owner', 'developer']`, so the customer scope is the one that resolves those accounts. Sending `app: 'developer'` from the market owner's login would fail to find the account.

All six are lazily loaded by `AppRouter`, so a customer never downloads the shopkeeper, delivery, or admin bundles (or Leaflet, which only the map routes pull in).

Every app except `#/admin` polls `GET /api/orders` every 5s and pauses while the tab is hidden. The previous localStorage `vegdrop_orders` + `BroadcastChannel` mirror is **deliberately gone**: the server scopes orders by role, but a shared browser-storage key is readable by every app on the origin, so mirroring leaked one role's order list into another's. Don't reintroduce cross-app state sharing through web storage.

The role checks in these components are **UX gates only**. The API authorizes every request independently, so bypassing one in the browser grants nothing.

**A role redirect uses `location.replace`, never `location.hash =`.** Assigning pushed the role app on top of the storefront entry it came from, so back returned to the storefront, which restored the session and redirected forward again — a shopkeeper or rider could press back forever and never leave. `OTHER_APP_HASH` in `App.jsx` is the one map of where each role goes.

### The back button

**What back does is whatever browser history says**, in a browser and in the Android app alike (`MainActivity` hands the button to `webView.goBack()`). `src/lib/backStack.js` keeps that history in step with the screen, and the rule is one entry per thing on it:

- **Tabs.** Home is the first entry. A bottom-nav tab is one entry above it, and tabs replace each other, so back from any of them returns Home and back on Home leaves the app. A page opened from a tab (Orders, from Account) stacks on top of it.
- **Layers.** Anything opened over a tab — product, category, search, basket, wallet, sheets, an account section, the map picker, sign-in — registers with `useBackLayer(open, close)`, which pushes an entry while it is open, and back closes the newest. Closing it any other way gives the entry back with `history.go(-1)`; a dead entry is a press that does nothing.

Every history operation goes through one queue, because `history.go()` lands asynchronously and a `pushState` issued before it lands is the entry it then steps back over — closing the basket and switching tab in one tap is exactly that case. `src/lib/backStack.test.js` pins it against a fake History.

Things that are easy to get wrong here:

- **Put `useBackLayer` where the open/closed state lives**, not inside the overlay. App unmounts its whole tree while the sign-in screen is up, and a basket still open behind it must keep its entry.
- **Never `pushState`, `replaceState` or `history.go` directly** in the customer app — it desynchronises the count the module keeps, and back starts landing one entry off.
- **An overlay rendered inside `PageTransition` must portal to `document.body`.** Its transform is a containing block for `position: fixed`, so a "full-screen" sheet is centred on the whole page, far below the viewport, with only its backdrop visible. `LocationRequiredSheet` and `MapLocationPicker` both portal for this reason.
- **Sign-in returns to the tab it was opened from** (`returnTabRef`), and a guest placing an order is sent there rather than shown a toast: the basket stays open behind it.

### Authentication — server-authoritative, passwordless

This is the part most likely to be misunderstood, because two earlier versions did it differently.

**There are no passwords anywhere in this system.** No `passwordHash` field, no hashing service, no password policy, no change-password endpoint. Possession of the phone number is the credential of record: a challenge is bound to a phone, and that is the number a session is issued for.

**A code goes to the phone and nowhere else.** It was copied to a verified email for a while, and that was removed deliberately: once a code reaches a mailbox, whoever reads that mailbox can sign in, so account security became the **weaker** of the two channels. The case it insured against — a number the transport cannot reach — is covered properly by reverse OTP, which proves the number instead of routing around it.

What went with it: `POST /api/auth/email/start` and `/verify`, the `email_change` OTP purpose, `User.emailVerifiedAt`, and the email branch of `notify.sendOtp`.

**Dropping the field needed a migration, not just a schema edit.** `db/migrations.js` → `migrateDroppedEmailVerification()` unsets `emailVerifiedAt` on every boot. Mongoose will not write an undeclared field, but it will not remove one either, so every account predating the change would have gone on carrying a timestamp asserting that someone proved an address — through a flow that no longer exists. `test/migrations.test.js` writes through the raw collection to reproduce that state, because the field can no longer be created through the model. The email **transport** is untouched and still live — `routes/markets.js` sends stall approval and suspension notices through `sendNotice`. It is codes that no longer go there.

**`PATCH /api/users/:id` accepts `email` again; it still refuses `phone`.** The address was refused while codes were delivered to it, because any address a session could set was a way in: a briefly-stolen session could point it at the attacker and receive every future code. Nothing is delivered there now, so setting one grants nothing — it is where a stall notice goes. `phone` stays out, because it IS the credential; changing it goes through `POST /api/auth/phone/start`, which proves the new number first.

Email delivery is **best effort**: `services/otp.js` sends the copy after the phone leg has already succeeded, and swallows failures. A dead mail server must not fail a sign-in whose code was already delivered. A phone failure is still fatal.

**The client never decides anything about identity.** It does not derive roles or validate codes. Sign-in is two calls:

1. `POST /api/auth/otp/start` — `{ phone, name? }`, returns `202` with an OTP challenge. **No token is issued here.**
2. `POST /api/auth/otp/verify` — `{ challengeId, code }`, returns the access token and sets the refresh cookie.

**Sign-in and sign-up are the same two calls, deliberately.** A number with no account gets one created at step 2; an existing one is signed in. Splitting them would make "no account for this number" an observable difference, so `start` answers identically either way and `verify`'s response does not reveal which happened. `name` is used only when creating, and is ignored for an existing account — it cannot rename someone else's.

A self-created account is always a `customer`. Privileged roles are assigned only via `PATCH /api/users/:id/role` by an admin, and signing in through the public flow never changes an existing role — with one deliberate exception, below.

**One contact backs one account *per role*, not one account overall.** A phone number is a person, and a person plausibly wants to shop, sell, and deliver through the same one — so uniqueness on `User` is the compound `(email, role)` / `(phone, role)`, never `(email)` / `(phone)`. One email may hold a customer account, a shopkeeper account and a delivery account at once; it may never hold two of the same role. Each is a **fully separate document** with its own `_id`, order history and duty status. There is no shared profile object above them, and nothing links them but the contact string itself.

Which of them a request means is decided by **which app asked**, via the `app` field on `/auth/lookup` and `/auth/otp/start` and the `APP_ROLE_SCOPE` map in `routes/auth.js`. This is not cosmetic: without it a bare email is ambiguous, and the shopkeeper app would resolve a customer account and sign the user into the wrong thing. When adding a route that resolves an account from a contact, scope it — `findByIdentifier(identifier, roles)` takes the roles for exactly this reason.

Two consequences that have already bitten:

- **`services/otp.js` scopes its cooldown and supersede queries by account** (`{ user: user._id }`), not by destination. Keyed on destination alone, one person requesting a shopkeeper code moments after a customer code would have had the second throttled, or the first silently invalidated.
- **The uniqueness change needs a migration to mean anything on an existing database.** `ensureIndexes` uses `createIndexes`, which never drops, so the legacy global-unique `email_1`/`phone_1` survive and go on vetoing second-role registrations with E11000 — reaching the user as "an account already exists for those details" — while the new compound indexes sit alongside them working perfectly. `db/migrations.js` → `migrateUserContactIndexes()` drops them on every boot. **No test could have caught this**: `test/helpers.js` indexes a database created seconds earlier, which has no history to be wrong about. `test/migrations.test.js` is the one place that installs the old indexes first and asserts on what follows.

**Account administration is `developer` only.** `market_owner` used to share it, which was too much authority for what that role is: a market owner is a business partner running a marketplace, not platform staff. Because the role endpoint accepts any value in `ROLES` and only blocks *self*-modification, sharing it meant any market owner could promote a second account they controlled to `developer` and inherit everything `developer` bypasses. `GET /api/users` returns `toPublicJSON()`, which carries `email` and `phone`, so it also handed them the entire customer table — the same competitor-to-competitor leak `visibilityFilter` in `routes/orders.js` was rewritten to close. Nothing is lost by narrowing it: a market owner already gets every market-scoped view they need (the stall-request queue carries each applicant's name and number, `/:id/stalls` lists their traders, `/:id/analytics` reports performance), and the client only ever rendered the user list inside `DeveloperPanel`.

**Registration proves the phone, and asks for nothing else but a name.** It used to prove two contacts, and the email leg was the *required* one — so an account could be created having proved only an address, which inverted the model: the credential of record was the contact nobody demonstrated control of.

**No email is collected at sign-up, sign-in, or anywhere in `LoginPage`.** An account is created without one. An address is attached later from the profile, through `PATCH /api/users/:id`, by anyone who wants the stall notices in `routes/markets.js` — which in practice means shopkeepers, though nothing enforces that and customers may add one too. Optional for everyone, asked of no one.

`POST /register/verify` takes either an outbound code pair or a reverse-OTP `phoneToken`, **exactly one, never neither**; there is no longer a shape of that request that mints an account without a proved number, and so no more `pendingPhone` for new accounts.

**Vendor self-registration** (`/auth/vendor/register/start` → `/vendor/register/verify`) is the *same* flow as customer registration — phone proved, nothing else asked, phone-unreachable falling through to reverse OTP the same way — sharing an implementation (`startRegistrationChallenge`/`completeRegistration` in `routes/auth.js`). It differs only in which role the account gets and which OTP `purpose` guards it: `vendor_registration` is a distinct enum value on `OtpChallenge`, not `registration` plus a payload flag, so a code issued for a customer sign-up can never be redeemed to mint a `shopkeeper` account. The role is hardcoded in the route, never read from a body.

A vendor account created this way is inert until two separate things are true. It has no KYC record, and `middleware/vendorVerified.js` refuses every catalog write in `routes/products.js` until the bank account is verified (see Vendor KYC, below). Clearing KYC then grants writes only to **its own listings**: `Product.createdBy` is stamped from the session at creation and checked on every later write, so one vendor cannot reprice, empty or delist another's range. A null `createdBy` — seeded catalog, and anything predating the field — is administrable by `market_owner`/`developer` only; "unowned" deliberately does not mean "claimable by the first vendor to ask".

The phone a session is issued for comes from the **stored challenge**, never from the verify request body — otherwise holding a challenge id would let you point it at a number you don't control.

Brute-force protection is per challenge (attempts counted atomically, challenge dies at the cap) plus two rate limiters that must both exist: one keyed on the **destination** number, so rotating IPs cannot flood one person, and one keyed on the **caller**, so one source cannot walk a list of numbers making the bot send unsolicited messages — which is the fastest way to get the WhatsApp number banned.

Token handling, in `src/services/apiClient.js`:

- **Access token lives in a module-scoped variable — never localStorage.** Web storage is readable by any script that achieves XSS.
- **Refresh token is an httpOnly `SameSite=Strict` cookie**, so JavaScript cannot read it at all. Sessions restore on mount via `restoreSession()`.
- A `401` triggers one silent refresh and one retry; concurrent 401s share a single in-flight refresh.
- **That dedupe is per tab, so the server cannot assume one refresh per cookie.** `consumeRefreshToken` retires the token in the same `findOneAndUpdate` that checks it, and a token presented again within 30 s of its *rotation* gets a sibling instead of tripping reuse detection — two tabs, or a refresh whose response was lost on mobile data, used to sign a legitimate user out. The window never applies once a family is deliberately ended: logout, logout-all, reuse and suspension all set `familyRevokedAt` on every token in scope, rotated ones included. Logout ends the whole family, not just the presented token.

**There is no offline auth fallback, deliberately.** A failed request is a failure. The previous client treated a network error as permission to authenticate itself locally, which made login bypassable by going offline. Offline degrades to read-only catalog browsing.

Stateless access tokens are revoked by incrementing `user.tokenVersion`; `middleware/auth.js` compares the token's `tv` claim against the live record and re-reads the role from the database on every request, so a demotion applies immediately.

### OTP delivery

`services/notify.js` resolves a transport **per channel**, lazily. `email` and
`sms` are separate because every real provider handles one or the other, never
both. A single global transport once meant configuring WhatsApp broke delivery
for everything addressed to an inbox; keyed by channel, an unconfigured or broken
channel only affects what is addressed to it. Codes go to `sms` only — `email`
now carries stall notices and nothing else.

The `sms` channel is WhatsApp or Fast2SMS (or the console stub). The `email`
channel is a chain of **HTTP** providers — Brevo, SendGrid, MailerSend, Mailtrap,
Plunk, Resend — tried in `EMAIL_PROVIDER_ORDER` until one delivers, with SMTP via
nodemailer (`SMTP_HOST` + `SMTP_FROM`) as one more option rather than the only
one. HTTP is not a preference: **Railway blocks outbound SMTP on its Hobby and
Trial plans**, so nodemailer fails with `ESOCKET` before it reaches a credential,
and a host configured with SMTP alone silently sends nothing. Neither transport ever logs the code, and both mask the
destination — only the console stub prints codes, and production refuses to boot
on it.

Phone transports, via `NOTIFY_TRANSPORT`:

| Value | What it is |
|---|---|
| `console` | dev stub, prints codes; **production refuses to boot on it** |
| `whatsapp` | official Cloud API; approved template, paid per message |
| `fast2sms` | Fast2SMS `otp` route; plain SMS to Indian numbers, no template or DLT approval, wording fixed by Fast2SMS |
| `smsgate` | SMS Gateway for Android: an Android phone sends the code from its own SIM via the app's cloud relay. **Stopgap only** |

`fast2sms` is the cheap option (about ₹0.35 a code without DLT). It is selected
automatically when `FAST2SMS_API_KEY` is set and WhatsApp is not; with both set,
WhatsApp wins unless `NOTIFY_TRANSPORT=fast2sms`.

**`NOTIFY_TRANSPORT` chooses which transport is tried FIRST, not which may ever
be tried.** It used to mean both, and that was a live outage: this project's own
host had WhatsApp fully configured and was pinned to `fast2sms`, Fast2SMS
answered `status_code 996` ("complete website verification") to every send, and
because sign-in here is passwordless that is every customer pushed onto reverse
OTP — the one path that survives it — while a paid-for, working transport sat
one `if` away, never tried. (Not a total lockout, and worth stating precisely:
`routes/auth.js` catches `OTP_DELIVERY_FAILED`, and because
`WHATSAPP_INBOX_NUMBER` and `WHATSAPP_APP_SECRET` are both set it answers
`challengeId: null` rather than throwing, so the sign-in screen offers
`ReverseOtpPanel`. Everyone who did not choose "verify by sending us a message"
got nothing.) `configuredPhoneTransports()` now puts
the chosen transport first and every OTHER transport holding credentials after
it, and `failoverTransport()` walks the chain until one accepts.

**A fallback send carries the SAME code**, because the code is generated in
`services/otp.js` and passed down — so the worst case is one person receiving the
same six digits twice, never two codes of which only one works. That property is
what makes failing over safe here, and it is the first thing to re-check if a
code is ever generated inside a transport instead. A transport that throws has
already exhausted its own retries (fast2sms retries 408/429/5xx internally), so
reaching the next one means the previous is done trying, not busy. When all of
them refuse, the last error is rethrown so the caller still answers one generic
`503 OTP_DELIVERY_FAILED` — provider detail must never reach the client, or
"not a WhatsApp user" becomes an account-enumeration oracle.

A host with one transport gets no wrapper and behaves exactly as before.
`test/notifyFailover.test.js` pins the order and all three outcomes, including
that a SUCCESSFUL primary never triggers a second send — every fallback costs
money and arrives on somebody's phone. `services/transports/fast2sms.js`
judges success on the response body (`return: true`), not the HTTP status,
because Fast2SMS can reject with a 200.

**`smsgate` is a person's SIM doing a business's job, and is documented as a
stopgap for that reason.** Operators cap SMS per SIM per day and flag machine-like
traffic; a blocked SIM is every code undelivered at once — the same failure that
removed the unofficial WhatsApp client. Its 2xx means the relay *accepted* the
message, not that the phone sent it, so keep a reverse-OTP channel configured: a
code that never arrives is exactly what "verify by sending us a message" is for.
The transport sends the composed `text` (it has no template), and like the others
never logs it, because it contains the code. `OTP_OUTBOUND_FIRST` defaults on for
it, as for fast2sms.

Two Fast2SMS routes: the default `otp` route (`/dev/bulkV2`), which Fast2SMS
refuses with `status_code 996` until the account's website is verified, and the
OTP template API (`/dev/otp/send`), used when `FAST2SMS_OTP_ID` is set. Both send
**our own code** (so hashing, expiry and attempt limits stay in `services/otp.js`);
Fast2SMS's Verify OTP / Resend OTP endpoints are deliberately not used, to avoid
a second source of truth for whether a code is right.

**Code first, reverse OTP as the fallback (`OTP_OUTBOUND_FIRST`).** Historically,
turning a reverse-OTP channel on meant the outbound code was *never attempted* —
`routes/auth.js` treated reverse OTP as a replacement. That silently ignores a
configured SMS transport, so `config.otp.outboundFirst` (default **true for
fast2sms, false for everything else**, overridable) makes reverse OTP the
fallback instead: `/auth/otp/start` and `/register/start` try the transport, and
the sign-in screen (`LoginPage.jsx`) shows the six-box code entry. A response with
no `challengeId` (nothing sent, a failed send, a deployment that is still
reverse-only) makes the same screen show `ReverseOtpPanel`; when a code *was*
sent and `reverseAvailable` is true, the code screen offers "verify by sending us
a message", and the reverse panel offers "text me a code instead". A thrown error
(no transport, nothing to fall back to) is shown with Try again rather than a
reverse panel the server has no channel for.

`reverseAvailable` is on both start responses for that reason. Resend is gated by
a 30 s client countdown that mirrors `OTP_RESEND_COOLDOWN_SECONDS`; the server
still enforces it (`OTP_COOLDOWN`, 429), so going Back and re-entering the same
number inside the window shows an error until it passes — the challenge id of a
code already sent cannot be recovered.

There is no `OTP_CHANNEL` setting — it was removed rather than left as a knob
that can no longer change anything.

WhatsApp is a **transport, not a channel**. `OtpChallenge.channel` stays
`sms`/`email`, so the `phoneVerifiedAt` logic in `routes/auth.js` is untouched —
a code delivered over WhatsApp still verifies the phone.

**Because sign-in is passwordless, the transport is very nearly a hard
dependency**: if codes cannot be delivered, the ordinary way in stops working for
everyone. Reverse OTP (below) is the one path that survives it, because it never
sends anything — but it is opt-in per sign-in, so an outbound outage still breaks
the default flow for anyone who does not choose it.

That is why there is no longer a `whatsapp_bot` option. An unofficial WhatsApp
Web client (`server/bot/`, baileys, a second process behind a loopback bridge)
used to be a third choice — free, no Meta account, no template approval, and in
breach of WhatsApp's Terms of Service. It was removed rather than left available
with a warning: the transport IS the authentication system here, so a banned
number is not a degraded notification path, it is every user locked out at once
with no way back in. Cheap message delivery is not worth putting sign-in on an
account someone else can revoke without notice.

**Don't reintroduce it.** If Cloud API templates are too slow to approve for a
given environment, add an SMS provider — not a client that impersonates a
person's WhatsApp.

Things that are easy to get wrong here:

- **WhatsApp cannot send free-form business-initiated text.** Every code goes
  through a Meta-approved template of category `AUTHENTICATION`, whose body takes
  exactly one variable. A `type: "text"` send looks accepted and never arrives.
- **The transport never logs the code** and masks the destination. The console
  stub prints codes on purpose; a real provider transport must not.
- **Meta's HTTP status is never reused as the client's.** A 400 from Graph means
  our template is wrong, not that the caller's request was — the same mistake
  `middleware/errors.js` calls out for the Razorpay client. Every failure becomes
  one generic `503 OTP_DELIVERY_FAILED`, which also stops "not a WhatsApp user"
  from being an account-enumeration oracle.
- **`POST /messages` returning 200 does not mean delivered.** Delivery status
  arrives only at `/api/whatsapp/webhook`, which is mounted *above* the database
  gate (it needs no database) and authenticates Meta via an
  `X-Hub-Signature-256` HMAC. That HMAC covers the exact bytes sent, which is why
  `app.js` retains `req.rawBody` for that one path — re-serialising the parsed
  body does not reproduce them.
- **The webhook never replies to an inbound message.** Two reasons: no template
  is approved for anything but the code, and a reply inside the 24-hour service
  window can be billable — which would turn reverse OTP, whose whole point is
  costing nothing, into a paid flow.

### The app-store reviewer's sign-in

Google Play's reviewer cannot receive a code at an Indian number and cannot message our inbox from one, so a passwordless app stops them at the code box — and Play rejects an app whose login it cannot get past ("App access"). `REVIEW_LOGIN_PHONE` + `REVIEW_LOGIN_CODE` let **one** number sign in from the **customer** app with **one** fixed code, sending nothing. It rides the ordinary `/auth/lookup` → `/auth/otp/start` → `/auth/otp/verify` calls; only how the code is chosen differs (`reviewCode` in `services/otp.js`), so hashing, the attempt cap, single use and expiry are the already-tested path.

It is a static credential on production, on purpose, and these are what keep it narrow (`services/reviewLogin.js`, pinned by `test/reviewLogin.test.js`):

- **It only ever signs in an account it created**, marked `User.reviewAccount`. A number that already holds an unmarked customer account — a real person's, or a typo in the variable — gets an ordinary code sent to the real phone. Misconfiguration fails shut.
- **`checkout.placeOrder` refuses a marked account** (`403 REVIEW_ACCOUNT`), so neither the reviewer nor anyone who learns the code can put an order in front of a real shop or send a rider. It is in `placeOrder`, not a route, because the basket, the cooking assistant and the schedule sweeper all pass through it.
- **Customer app and `role: 'customer'` only.** The other apps never take the path, and a promoted review account is not what the bypass finds.
- **The code is validated at boot** (`config/reviewLogin.js`): both variables or neither, six digits, and not a guessable shape. Its strength is its randomness; the per-number limiter and the five-attempt cap only bound guessing a code that is not on the first page of a list.
- **The account is created on first lookup, not at boot**, because the customer app looks a number up first and an unknown one is sent to the registration form, which this does not cover.

Turning it off is unsetting either variable; the marked account stays, and stays unable to order.

### Reverse OTP — proving a number by receiving a message

The flow above proves someone can *receive* at a number. Reverse OTP proves they
can *send* from it: the server shows a 6-character code, the user messages it to
our inbox from their own phone, and an inbound webhook matches it. It is an
**alternative the user picks on the sign-in screen, never a replacement**, and it
covers sign-in, the registration phone leg, and phone change.

What it actually buys, stated precisely because the usual pitch overstates it:
inbound messages are free, no `AUTHENTICATION` template approval is needed, and
nothing can silently fail to deliver because nothing is delivered. It does **not**
remove the Meta dependency — the app, the WABA number and `WHATSAPP_APP_SECRET`
are all still required to receive and authenticate the webhook.

**The code is not the secret.** It is displayed on screen and travels through the
user's own messaging app. What proves the claim is that the message arrived FROM
the number being claimed; the code only decides *which* pending session an
arriving message settles, and stops an old message from settling a new login.
Two things follow. `services/reverseOtp.js` HMACs the code **without** a
per-challenge salt — unlike `services/otp.js`, which mixes the challenge id in —
because the challenge has to be found *from* the code. And hashing here is
defence in depth rather than load-bearing.

**The two channels are not equally strong, and this is surfaced rather than
buried.** WhatsApp webhooks are HMAC-signed by Meta over the raw body and the
sender is Meta's own record. The SMS relay (`POST /api/gateway/reverse-otp-sms`,
authenticated by a shared `X-Gateway-Secret`) reports whatever an Android app read
out of an SMS header, on a network where sender IDs can be forged — the secret
proves the *relay* is ours, not the sender it names. `/start` therefore returns
`assurance: 'high'` / `'low'` per channel and the UI says so.

That Android relay app is not part of this repository and should not become one.
An off-the-shelf forwarder already satisfies the contract, and the endpoint
assumes nothing about the relay beyond the shared secret precisely so that stays
true. `docs/sms-relay-setup.md` names the app and the exact rule to configure —
including the SIM-slot and text filters, which are together the only thing
keeping the relay handset's personal SMS off our server, and which both default
to off.

Things worth knowing:

- **Three KV keys collapse into one document.** A Redis design wants `code:`,
  `token:` and a sender index written and expired together; `ReverseOtpChallenge`
  makes them three indexes on one row, so they cannot drift and one TTL clears
  all of it. Its TTL index is declared separately from the field, for the reason
  spelled out on `OtpChallenge`.
- **Every match is a single conditional `findOneAndUpdate`,** never a read then a
  write. `verifiedAt: null` in each failure-flag filter is the whole of the
  "verified always wins" rule: once a correct send lands, a concurrent
  wrong-number message cannot paint a stale `mismatch` over it.
- **Silence is the failure mode this feature exists to avoid.** A right code from
  the wrong number sets `mismatch`; a message from a known number carrying no
  valid code sets `badCode`. Without both, a typo leaves the user watching
  "waiting" forever with nothing to act on.
- **`app` is read from the stored challenge, never the completing request.** It
  gates whether an unknown number may become an account — only the customer app
  may, exactly as at `/otp/start`.
- **Status and complete are separate calls.** `GET /status` is a plain read
  called hundreds of times per verification; minting a session from it would make
  a GET set a refresh cookie.
- **Polling is exempted from `globalLimiter`** (see `GLOBAL_LIMIT_EXEMPT`) and
  metered per token instead. At 2s for ten minutes one verification would spend a
  third of the per-IP budget, and on a shared connection — one market, one wifi —
  that locks everyone else out of the API.
- **`config` is frozen at load, so channel settings cannot be toggled per test.**
  `test/reverseOtp.test.js` sets `WHATSAPP_APP_SECRET` at the top of the file,
  before requiring `./helpers`, because `node --test` gives each file its own
  process. Setting it in `helpers.js` would flip `whatsapp.test.js`'s assertion
  that an unsigned POST is refused with 503 *because* no secret is configured.

### Profile pictures

An account is pictured in one of two ways: one of the built-in avatars, or the first letter of the name. The second is a fallback, not a second option — an account that has chosen nothing and one carrying an avatar key this build does not recognise both land there.

**Uploading a photo was removed, and removed completely.** Gone: the `UserAvatar` collection, `GET /api/users/:id/avatar`, the `{ image }` branch of the write, the size cap and `config.avatar`, the jpeg/webp allow-list, `avatar.photoUpdatedAt`, `toAvatarJpeg` in `services/imageCapture.js`, the picker's Photo tab, and the client-side fetch keyed on that timestamp. `db/migrations.js` → `migrateRemovedAvatarPhotos()` drops the stored photographs on every boot.

**The bytes are deleted rather than left orphaned, and that is the point of the migration.** Nothing reads them any more, so leaving them would break nothing — they would simply be photographs of people's faces that their owners can no longer see, edit or delete, because every screen and endpoint that reached them is gone. A dropped feature must not turn its data into a permanent holding of personal images nobody can act on. `avatar.photoUpdatedAt` goes for the same reason `emailVerifiedAt` did: a leftover timestamp asserting "this account has a photo" is exactly what a later change reads again without checking whether anything still writes it.

**What the deletion took with it is worth knowing, because it all comes back with the feature** rather than being re-derived: user-supplied bytes rendered back into a page (which is why SVG was refused — it is a script container), a body limit an order of magnitude above every other route's, EXIF stripping performed in the browser where it cannot be relied on, and a second collection to keep in step with the user record. A drawn avatar has none of them.

**`PUT /api/users/:id/avatar` stays a single writer on its own path.** It now takes `{ preset, skinTone?, hair? }` and nothing else — `.strict()` refuses an `image`, so a client sending one is told 400 rather than having it silently stripped and being told 200. `.strict()` likewise still refuses `avatar` on `PATCH /api/users/:id`, so the picture keeps exactly one door.

**One removal has already bitten, and it is the reason to read `app.js` before touching this route.** `LARGE_BODY_PATHS` there names paths that are *deliberately left unparsed* so a route can mount its own bigger parser. The avatar path was one of them. Deleting the route's parser without removing that entry left `req.body` undefined, and every valid write failed validation as "expected object, received undefined". The entry is gone and the route takes the ordinary 100 KB parser; an exemption that outlives its reason is a raised ceiling nobody remembers granting.

**Three slugs travel on the profile read, and there is no companion fetch.** `User.avatar` carries `preset`, `skinTone` and `hair`, all cosmetic and all tiny — which matters because `middleware/auth.js` re-reads the whole `User` document on every authenticated request and the three role apps poll orders every five seconds. That hot path is exactly why the image was never on this document, and why nothing image-shaped should be put back on it. Same reasoning, at length, on `models/StallPhoto.js`.

**The preset list is not duplicated on the server.** `src/data/avatars.js` is the only definition; the route stores whatever slug it is sent, length-capped and pattern-checked. An enum on the server would make adding an avatar a two-halves change that fails as drift, and there is nothing to protect — the key is cosmetic, and an unknown one renders as initials.

**The built-in avatars are drawn, not emoji.** `components/AvatarArt.jsx` holds twelve inline-SVG mascots; `avatars.js` holds the roster, the tile gradients, and an emoji that renders *only* for a key with no drawing. Vector for the same reason the splash screen is: raster art would be twelve requests, and the same mascot is drawn on the account header at four times the picker's size. Two things here have already been got wrong:

- **A `transform` attribute and the CSS `transform` property are the same property, and the stylesheet wins.** Putting `.vd-mascot-top` on the element that also carries `transform="translate(…)"` silently discards the translate and parks the leaves in the corner of the tile. The `Top` wrapper exists to keep placement and animation on different elements; `transform-box: fill-box` is likewise required, or a percentage `transform-origin` resolves against the viewport and the eyes blink off-screen.
- **Each tile's background contrasts with its mascot rather than matching it.** A red tomato on a red tile is a silhouette, which is why the greens sit on warm grounds and the reds and oranges on cool ones.

The idle animation lives entirely in `.vd-mascot-*` in `index.css`, stated as settled values with keyframes moving away and back, so `prefers-reduced-motion` is one `animation: none` block — the same invariant as the `.vd-splash-*` set. Delays are staggered by grid index; without that, twelve mascots bob in lockstep and read as one mechanism.

### Vendor KYC

Holding the `shopkeeper` role no longer implies a human vetted the account, so catalog writes are gated separately. `middleware/vendorVerified.js` guards every write in `routes/products.js` and refuses unless the caller's `VendorKyc.status` is `verified`. `market_owner` and `developer` bypass it; neither sells anything.

The status is read from the database on every request, never cached in the JWT — a de-verified vendor must stop trading immediately, the same reasoning behind re-reading `role` in `middleware/auth.js`.

What is collected is a legal name, bank name, bank account number, IFSC and a UPI ID — no PAN; there is no identity-uniqueness check, only **control of the settlement account**, proven by a penny drop. Format validation shows a UPI ID is well-formed; only receiving money proves the vendor can see that account. When the provider reports a beneficiary name for the UPI ID, it must loosely match the declared legal name.

**The penny-drop amount is randomised (1–100 paise) and must be reported exactly.** A fixed ₹1 with a "did you receive it?" button would verify nothing — anyone could click yes. Only its HMAC is stored, exactly like an OTP code, so a database read does not hand over the answer. Attempts are counted atomically before comparison and the record is rejected at the cap.

The bank account number is encrypted with AES-256-GCM (`services/fieldCrypto.js`) and only ever returned masked to the last four digits.

`services/payouts.js` is a provider interface: RazorpayX when `RAZORPAYX_*` is configured, a console-logging mock otherwise. Production boot refuses the mock. Provider failures surface as **502, never the upstream status** — RazorpayX rejecting our request is our integration fault, and reporting it as a 400 would tell the vendor they typed something wrong when they did not.

### Market boundaries and being on site

A market owner registers a market by **walking its perimeter**: standing at each corner and dropping a GPS node. The nodes close into a GeoJSON Polygon on `Market.boundary`, and a shopkeeper applying for a stall has to be standing inside it.

**`location` and `boundary` answer different questions and neither replaces the other.** The pin is what `$geoNear` ranks on for "markets near me" and what a rider's map shows; the polygon is only ever consulted to decide whether somebody is standing in the market.

**Adding the second geo index means every `$geoNear` on `Market` must now name its `key`.** With two 2dsphere indexes on one collection, `$geoNear` refuses to choose and fails with `IndexNotFound` — which reads like a *missing* index and sends you looking in the wrong place. `routes/markets.js` `/nearby` and `services/sourcing.js` both pass `key: 'location'`. This is the same trap already documented on `User`, and it broke twelve tests the first time.

**`services/geoFence.js` does the geometry in a local metre frame, not in degrees.** A degree of longitude at Indian latitudes is ~0.954 of a degree of latitude, so a market that is square on the ground is a rectangle in degree space and its area is out by ~9%. Every planar test — self-intersection, area, containment, distance to an edge — projects first. The ring is also **wound counter-clockwise before storage**: MongoDB can read a clockwise exterior ring as *everywhere on Earth except this market*, which would make every containment test pass.

**What a presence check proves, stated honestly.** Browser geolocation is self-reported and a determined person can feed us any coordinates they like. The check closes the accidental and casual cases — applying from home, guessing at a market never visited, a stale cached fix — and nothing more. It is a filter, not a proof. That is why a passing check is **shown to the market owner beside the request** (`Stall.joinProof` → `asRequest().presence`) rather than being the thing that decides: the owner's approval is still the real gate.

Three independent conditions, all in `config.presence`: the fix is precise enough, recent enough (so a phone cannot replay this morning's), and lands inside the polygon. The tolerance outside the ring **widens by the fix's own reported accuracy** — a ±8 m fix landing 60 m out is somewhere else, a ±90 m fix landing 60 m out is consistent with standing on the line.

**A market with no boundary must go on working.** Every market predating this has `boundary: null`, and `checkPresence` falls back to a radius around the pin. Treating absence as "refuse" would have locked every shopkeeper out of every existing market on deploy. `test/marketBoundary.test.js` pins that case specifically.

**The polygon is not public.** `GET /api/markets/:id` is `optionalAuth`, so it emits `hasBoundary` and strips `boundary`; `publicMarket()` does the same for the list. A fence is only useful while its exact line is not published to whoever might want to stand just inside it. The owner gets the outline back on `GET /markets/mine`, and every market-shaped response on that router projects `boundary` through the same `boundaryView()` — one field arriving in two shapes is how a client ends up blanking its own card on an unrelated save.

**`GET /:id/stall-number-check` is rate limited because the enumerated version of its answer is a competitor's tenancy map.** It answers about one number the caller names, never lists a market's stalls, and matches case-insensitively with the input regex-escaped — real stall numbers contain `/` and `-` routinely ("Shed 3/4"). It reports *taken*, it does not refuse: uniqueness binds approved stalls only, and an applicant who genuinely trades at a number our records show as let is exactly what the approval step is for.

### The daily price round

**`updatedAt` is the price's history; `confirmedAt` is the owner's attention.** They are different facts and the daily screen needs both. Most of a sheet holds steady day to day, so the common morning action is "yesterday's numbers still stand" — and that cannot be recorded by `updatedAt`, which on a normal day says "three weeks ago" for most lines.

Nor can the client just resubmit the sheet to bump it: `PricesTab` deliberately sends only dirty rows, and sending them all would rewrite `updatedBy` on lines nobody touched while telling `MarketPriceHistory` nothing, since the history only records real changes.

So `POST /:id/prices/confirm` writes **one field and no history**, with `timestamps: false` so `updatedAt` does not move. It is not a cheaper `PUT`; it is the other half of the vocabulary. Routing it through the `PUT` instead would emit a history row for every line not yet on the sheet and hit the 500-row body cap on a large market.

**A "day" is IST, not the server's clock.** `utils/marketDay.js` shifts by `config.marketDay.timezoneOffsetMinutes`. A market prices its first crates around 5am IST, which is 23:30 UTC *the previous day* — keyed on UTC midnight, the busiest hour of the morning files under yesterday and the owner opens the app to find work they just did already counted stale.

**This is not local to the price sheet: every date anywhere is a market day.** `startOfMarketDay()` is the only correct way to say "since midnight", and an aggregation that buckets by date must pass `timezone` to `$dateToString` — `routes/developer.js` builds that string once as `MARKET_TZ` from the same config value, so the pipeline and the JS cannot disagree about where a day starts. Three separate clocks had got into one endpoint there: KPIs on the server's local midnight, chart buckets on UTC, and weekday labels off a UTC date string read with local `getDay()`. On the UTC host this runs on, that filed every order placed before 05:30 IST under the previous day, so "Today's Orders" read zero through the market's busiest hour. `new Date('2026-09-12').getDay()` is the specific trap in the label case: it parses as UTC midnight and then reads the weekday in the server's zone.

The sheet also returns `previousPricePaise` — the last history point **strictly before today** — so the screen can show what moved. A line with none is new today, and is labelled that way rather than drawn as a zero delta.

### Sourcing — which seller fills an order

Two different things are called a shop here, and only one of them is ranked the same way.

**Market stalls.** `services/sourcing.js` → `planRound()` ranks every open, approved stall in a market against the lines still needing a taker: **coverage first** (a stall holding four of five items beats one holding a single item, because an order split across fewer stalls is one a rider can actually collect), then `activeLoad`, then stall number for determinism. Greedy set cover, capped at `maxStallsPerOrder`. Stalls with `autoAccept` and declared `StallInventory` are claimed for outright; the rest are offered and a human taps accept. Runs from `checkout.js` the moment a market order is placed.

**Independent shops** get the same idea and none of the same machinery, because an order placed with one is **all-or-nothing** — `checkout.js` refuses a basket whose lines are not all owned by that shop (`MIXED_SELLERS`). So there is nothing to split and no cascade; `POST /api/shops/nearby/coverage` simply ranks nearby shops by how much of the basket each holds, and only a shop that holds **all** of it can be ordered from. Distance is the last tiebreak, not the first: a nearer shop that cannot complete the order cannot be ordered from at all.

Things that are easy to get wrong here:

- **`Product.catalogItem` is what makes "the same item" mean anything across shops.** Each shop's listings are its own rows and `sku` is globally unique, so Ravi's tomatoes and Anand's tomatoes share nothing but a word. A shop-owned row points at the `owner: null` catalog row it is an instance of; a shared row's stays null because it already IS that item. **Nothing at runtime matches on names.** `migrateProductCatalogItem` does, once, to backfill — and leaves anything ambiguous or unmatched null rather than guessing, because a wrong link advertises produce a shop does not have and routes an order it cannot fill. It logs what it left unlinked; those listings are invisible to coverage until a vendor links them, which is why the vendor form says so.
- **A listing with no `catalogItem` is invisible to basket coverage** but perfectly visible to someone already browsing that shop. That is the intended shape, not a bug.
- **The basket is held as catalog items and translated at checkout.** `catalogKeyOf()` in `App.jsx` is the single definition of what a cart line is — a shop listing, a weight variant (`<catalogId>-500g`) and a plain catalog row all resolve through it. The coverage response carries a `catalogItem → this shop's productId` mapping, re-fetched at checkout rather than reused from the shop card, because the basket can change after a shop is picked. This is why `checkout.js` needed no change at all.
- **Choosing a shop no longer empties the basket, and that reversal has a condition.** It used to, because a basket named one seller's rows. It now carries over *only when the shop can fill it*, and every line is re-priced from that shop's own price — the original objection ("would show one price and charge another") is answered rather than dropped. A shop that cannot fill the basket still clears it.
- **The seed creates no shop-owned listings**, so independent-shop coverage has nothing to rank on a fresh database. `scripts/dev-with-memory-db.js` seeds three demo shops at 5/5, 4/5 and 3/5 — deliberately with the best-stocked one furthest away, so "ranked by coverage" cannot be mistaken for "ranked by distance". It lives there rather than in `utils/seed.js` because that seeder also runs at real boots and has the `remove-demo-seed` contract built around exactly what it creates.

  **This rule has been broken once, and the consequences were live.** The Developer Console work added `seedDemoOrdersAndData()` — nine paid orders, a wallet ledger, and a `VendorKyc` marked `verified` — straight into `seedIfEmpty`, guarded on `Order.countDocuments() === 0`. "Only seeds an empty database" is the condition a *launching production database* satisfies, and the outer `isProduction` guard was inert because the Railway host had no `NODE_ENV` set. The proof was one line in the production log: `[seed] created demo rider bank details.` It is now behind its own export, called only from `dev-with-memory-db.js`, and `test/seedDeployGuard.test.js` asserts the shared seeder fabricates no orders, no ledger and no verified KYC.

  **The demo accounts, markets and stalls followed them out for the same reason, and the guard went with them.** They used to be created by `seedIfEmpty` behind `config.isProduction || config.isDeployed`, which is how a `developer` account whose phone number is published in `utils/seed.js` reached the live database — and `isDeployed` is an allowlist of six platform markers, so a self-hosted deploy (EC2, Docker, k8s) sets none of them and gets no guard at all. A check that has to recognise every host it will ever run on will eventually meet one it does not know. They now live behind `seedDemoAccounts()`, which `server/index.js` never calls, so a real boot cannot create one by misdetecting its own environment — it does not run that code. The `isDeployed` throw inside that function is a backstop for a forgetful future caller, not the thing keeping the rows out.

  Where an environment check IS the only option: ask `config.requireRealServices` (which is exactly `isProduction || isDeployed`), never `isProduction` alone — same reasoning as `DEV_LOGIN`, and for the same reason it is the `isDeployed` half that is load-bearing. `NODE_ENV` is a claim the host makes; a platform marker is a fact about it. But prefer the call graph: **a rule of the form "this must not happen on a real server" is best kept by there being no path to it from one.**

### Handover codes — the rider types both

Every order changes hands twice, and each handover is confirmed by a six-digit code the **rider types** and **somebody else is shown**:

| Stage | Shown to | Typed at | Route the rider calls |
|---|---|---|---|
| pickup, independent shop | the shop, from the moment it accepts | the counter | `POST /api/orders/:id/verify-pickup` |
| pickup, market | **each stall**, its own code | that stall's pitch | `POST /api/rider/orders/:id/collect` `{ stallId, code }` |
| delivery, any order | the customer, once it is out for delivery | the door | `POST /api/orders/:id/verify-delivery`, or `/api/rider/orders/:id/deliver` for a market order |

Holders read their own code from `GET /api/orders/:id/pickup-code`, `GET /api/stalls/orders/:id/pickup-code` and `GET /api/orders/:id/delivery-code`, each with a `/reissue` sibling. `services/handover.js` holds the logic; `components/HandoverCodeCard.jsx` shows a code and `HandoverCodeEntry.jsx` takes one.

**The rule everything else follows: whoever submits a code must never be able to read it.** The rider submits both, so no endpoint may put either code in front of a `delivery` session. It used to run the other way for pickup — the rider was shown `Order.pickupCode` and the shopkeeper typed it — which meant the shopkeeper alone could advance the order once they had heard six digits. Now the shop cannot move the order at all and the rider cannot move it without the shop's code, so a false handover needs both of them.

**What a code proves, stated precisely because "OTP at the door" oversells it.** That the holder chose to release the goods to whoever held this rider's session at that moment. It does *not* prove they were standing together: a shopkeeper can read six digits down a phone and a customer can text theirs to a rider stuck in traffic. It makes a handover need both parties, and `verifiedBy`/`verifiedAt` make a false one attributable. It is not proof of delivery.

Things that are easy to get wrong here:

- **Codes live in `OrderHandover`, never on `Order`, and `select: false` is not why they are safe.** Measured against this codebase, `select: false` on an embedded code hides it from a plain `find` — but `.select('handover')` returns every code under the parent, `.select('handover.delivery')` returns that one, and `aggregate()` ignores `select: false` entirely. On top of that `routes/rider.js` accept and deliver, and `routes/orders.js` claim, return a raw `order.toJSON()` straight to the rider. A code on the order is one careless projection away from exactly the wrong person; a code in its own collection cannot ride any order read of any shape. `db/migrations.js` → `migrateDroppedPickupCode()` unsets the old field, because a leftover `pickupCode` is a live value the rider has already seen.
- **A code is created the first time its holder opens it, and nowhere else.** Not at checkout, not when a stall claims, not on a status write. That gives one mint site instead of one per transition, needs no backfill for orders already in flight, and survives a market order being re-sourced to a different market (`sourcing.js`), which would have stranded a code minted eagerly at claim time. The unique `{ order, stage, stall }` index — `stall` null for everything but a market pickup, and null is indexed — is what makes two first reads racing insert one document. It still **fails closed**: a rider cannot redeem a code nobody has been shown (`CODE_NOT_ISSUED`).
- **A market order gets one pickup code per stall, not one per order.** A single code the rider heard at the first stall would tick off stalls they never walked to. An order only reaches `collecting` once every line is packed, so one collect always releases everything a stall holds and its code is then retired; a second collect is refused as `ALREADY_VERIFIED`, never waved through.
- **Attempts are counted before comparing, on the document, and five lock it.** The same conditional `$inc` shape as `services/otp.js`. A locked code is dead even with the right digits; only its holder can reissue. The per-order limiters in `middleware/rateLimit.js` add a time window on top, but `base.skip` switches every limiter off under test — the document cap is the bound a test can actually drive. One limiter bucket per stage (and per stall): fumbled pickup guesses must not spend the budget a rider needs at the customer's door.
- **The code is plaintext, deliberately.** A holder has to be shown it again after a reload or on a second device, and web storage is off limits for it, so a hash will not do. What hashing buys against the rider is bought by the holder filter, the attempt cap and a constant-time compare; what it would buy against a database dump is not bought. That trade is written on the model so it is not rediscovered as a bug.
- **Holder routes are scoped to the holder and nobody else — not even `developer`.** A route that can hand an operator one live code is a route that can hand them all of them. What `developer` gets instead is the override: `PATCH /api/orders/:id/status` still accepts `Out for Delivery` and `Delivered` from a developer, for the dead phone at the door, and records who used it in `statusHistory.by`. Every other role is refused with `PICKUP_CODE_REQUIRED` / `DELIVERY_CODE_REQUIRED`.
- **The customer's code is released only while the order is out for delivery.** Earlier, a rider could ask for it over the phone before collecting anything, and the customer would have nothing left to confirm the delivery with.
- **`OTPBoxGroup` takes `autoComplete`.** `one-time-code` is right for a code the user was *sent*, and the phone offers it from their messages. It is wrong for a code read off someone else's screen — a rider typing a shop's code would be offered their own sign-in code — so the entry passes `off`.
- **`busy` is on duty.** The server sets it the moment a rider accepts a job and refuses to take a busy rider off duty. `DeliveryPanel` used to read only `online`, so any reload mid-job showed "You are off duty" and hid the job — and with it the box to type the customer's code into, leaving the order uncompletable by anyone but a developer.

`test/handoverCodes.test.js` covers delivery, market stalls, the override and the leak checks; `test/shopPickupHandoff.test.js` covers the shop counter and was rewritten rather than extended, because it was the executable statement of the old direction. Leak assertions search for the code as a *whole value*, never with `JSON.stringify().includes` — six digits turn up inside phone numbers, timestamps and ObjectIds, and a leak check that fails at random teaches everyone to ignore it. `test/helpers.js` fetches codes through the holder's own route (`shopPickupCode`, `stallPickupCode`, `deliveryCode`), so a test that completes a handover also proves the holder could see the code.

### The cooking assistant

`POST /api/agent/chat` is a recipe-and-ordering assistant (`services/agent/`): it matches dishes to vegetables the customer has, and can assemble a basket. `customer`/`developer` only, behind `agentChatLimiter`. With `OPENAI_API_KEY` a model drives the tools; without it — and whenever the provider fails — `runLocalTurn` answers on its own, so the local router has to be right by itself, not a demo fallback.

**Every recipe answer comes from the recipe book, never from memory.** `server/data/recipes.json` holds 94 home recipes. The first 83 were each written, then reviewed independently for culinary and data accuracy; the last 11 (Bengali, Gujarati, Maharashtrian, Kerala, Odia — the regions the book had none of) were cross-checked against published home recipes but have **not** had an independent review yet, and are the first to recheck if a customer reports a wrong quantity. Every recipe has: per-serving produce in grams tied to a `produce` key, kitchen staples marked `pantry`, 5–10 concrete steps, tips. `server/data/produce.json` is the vocabulary that ties a vegetable's names (aloo, bangaladumpa, urulaikizhangu) to the one catalog SKU it is sold as. The model path is told to use `get_recipe` quantities verbatim and to say plainly when the book lacks a dish; the local router says "I don't have a tested recipe for X" rather than answering with a near miss. Being wrong confidently is the failure that matters — a customer cannot tell a wrong recipe from a right one until dinner is ruined.

Matching rules that have each already been got wrong:

- **Match on canonical tokens, not strings.** Vegetable names become `veg:<key>`, form words (curry/kura, fry/vepudu, dal/pappu) become `form:<group>`, filler (Hinglish/Tenglish/Tamil chatter included) is dropped, and "with roti"/"no gravy" are removed before matching — from dish names too, or "tomato chutney *for dosa*" answers "masala dosa". A raw substring check matched "patta gobhi matar" (cabbage) to "gobhi matar" (cauliflower).
- **An exact name wins; the longer one first; at equal length the one typed verbatim.** "kakarakaya fry" and "karela fry" are both bitter-gourd-fry by token — the Telugu name means the Andhra dish. Two equally exact names are a choice to offer, never a guess.
- **Typo correction must not "correct" real words.** "butter" is one letter from "mutter" (peas) and turned paneer butter masala into matar paneer; words any dish name uses, and a short `REAL_WORDS` list, are never corrected.
- **"I have X" is not "make X"**, except when the typed name says more than its vegetables ("veg clear *soup* with celery").
- **Cards are `{ type: 'recipe' | 'recipe_match', ...recipe }`, so a recipe must never carry a `type` field** — the dish type is `dishType`. A `type: 'dry'` overwrote the card type and the client rendered nothing.

Ordering from a recipe resolves each vegetable by SKU first and then by name with the produce entry's exclusions (a name search for potato also finds Sweet Potato), counts packs from the pack size, and leaves out what the customer said they have.

`test/agentAccuracy.test.js` pins all of this, including customer-message sets in `test/fixtures/agentEvals*.json`, each written and labelled by an author who never saw the matcher. The bar: zero confident wrong dishes, ≥95% exact. When adding phrasing support, add a fresh blind set rather than tuning against these.

**Chat never places an order.** `propose` builds a preview and returns a `proposalId`; `POST /agent/confirm-order` is the only path that writes an `Order`, and `proposals.takeProposal(id, user._id)` is scoped to the caller so a proposal id is not a bearer token for someone else's basket. `test/agent.test.js` asserts `Order.countDocuments()` is still zero after a propose.

**"Order these" fills the cart; it still places nothing.** When the customer asks to order, buy or add — in any language — the model calls `propose_order` with `addToCart: true` (the local router does the same on its `wantsOrder` branch), and `withCartAction` in `runTurn.js` decides: `cartAction: 'added_to_cart'` only if every sellable line is at most `AUTO_CART_MAX_PACKS` (10, the voice agent's ceiling — the request may have been heard, not typed); otherwise `preview_only` with a `cartNote`, and the model is told to ask for a tap. The decision goes back in the tool result so the reply says "added" only when it was. `CookingAssistant` then fills the cart through `handleAssistantAddToCart` WITHOUT opening it — the customer is mid-conversation — and appends a `receipt` message (app language, never read aloud: the helper's reply in the customer's language is) with Undo and View cart. Undo subtracts exactly the packs it added, not a snapshot, so changes made in between survive. **A carted preview is revoked on the server** (`retireCarted`): left pending, the customer's next "yes" to "anything else?" matched `RE.confirm` and would have placed an order for what was already in their cart. `test/agentAutoCart.test.js` pins all of it. Confirming from chat remains the path for a basket the model suggested without being asked.

**Every tool argument is attacker-influenced, because the customer's own message steers the tool call.** An id in a tool call is not a capability — scope the query to `user._id` exactly as a route handler would. `get_order_status` filtered `{ _id: orderId, user: user._id }` and `Order` has no `user` path (it is `customer`), so `strictQuery` dropped the clause and the tool reported **any** order in the database — number, status, payment status, total and date — to any signed-in customer who asked about an id. Nothing failed and nothing logged; see the `strictQuery` discussion under Server layout for why this whole class is silent.

### The voice agent

Three steps, chosen by the shopper in **Account → Voice assistant** and stored in `vegdrop_voice_mode`: `low` is the AI Cook tab and nothing else, `medium` adds reading the screen and the cart aloud and changes nothing, `high` drives the app — opening screens, adding and removing lines, clearing the cart. **`payment` is in no step's list, and that is enforced in the mode table rather than at each handler.** Every payment phrasing is matched *before* the intents that act, so no wording of "buy it now" can reach one.

Five files, and the split between them is the design:

| File | What it decides |
|---|---|
| `lib/voiceCommands.js` | what a RECOGNISED utterance means (pure, offline, first) |
| `services/agent/voiceIntent.js` | what an unrecognised one meant (model, server, fallback) |
| `lib/voiceProducts.js` | which product or cart line a spoken NAME means (pure, every script) |
| `lib/voiceScreen.js` | what a screen SAYS about itself (pure) |
| `hooks/useVoiceAgent.js` | one spoken turn: listen, decide, do, answer |
| `App.jsx` (`voiceActions`) | what a command DOES in this app |

The hook knows nothing of the catalog, the cart or the tabs, and the `lib/` files are pure — which is why they are tested without a browser and the agent is not.

**Understanding is two stages; acting is one.** The keyword table is tried first, offline and instantly, and a sentence it recognises never waits on a network — the commands people repeat all day are exactly the ones it covers. Only a sentence it cannot place reaches `POST /api/agent/voice`, which is the half a table cannot do: people do not say "add two kg tomato", they say "tomato konchem veyyi".

The model also gets **a second chance at the vegetable, never at the verb**: when the table hears an add or a removal but no row on the sheet answers to the name ("vankaya veyyi" — there is no row called vankaya), the sentence goes to the model, and only an answer with the *same* intent is used. The first try wrote nothing, so the retry cannot double anything. In `low` the model is **never asked** (`modelCanHelp`): everything it could name beyond conversation is blocked there, so asking only put a round trip in front of every cooking question and occasionally answered one with "your setting is too low".

**The model names a command; it never runs one.** Whatever it returns goes back through the same mode gate and the same switch, so the ceiling the shopper set still holds, the catalog lookup and pack arithmetic are untouched, and `payment` is not in the list it may return at all. A wrong answer from it is a wrong *screen*, never a wrong *price*. `sanitizeSpokenIntent` in `services/agent/voiceIntent.js` is the gate — an unknown intent, a quantity of 200, a list of forty items and a `payment` that slipped through all become `chat` there, and `test/voiceIntent.test.js` drives it with the shapes a model actually produces. Its wording is used for the reply, and only when everything asked for landed: a partial result has to name what did not, and the model never saw this market's sheet. Every failure — no key, provider down, no connection — falls through to the cooking assistant, which is where an unrecognised sentence already went.

**The matcher itself is a keyword table, not a model call**, and the three reasons are in that order of weight: "remove everything from my cart" must be reached the same way every time; it answers offline and instantly, which is the only thing voice has to beat; and anything it does *not* recognise is not a failure — it falls through to the cooking assistant, which IS the model path. So the matcher only has to be sure about the small set of utterances that touch the screen.

Things that are easy to get wrong here:

- **Every keyword carries three spellings**: the Latin transliteration people speak ("vanta", "chupu"), plus Telugu and Devanagari, because a phone without the language pack returns romanised text while one with it returns script. Matching only one makes the feature work on one handset and not the next. Latin phrases match whole words; **Telugu and Devanagari match from the START of a word**, so a suffix is allowed ("కార్ట్‌లో", "डालना") but a phrase buried inside a longer word is not. They used to match anywhere, and Hindi paid for it: कीमत (price) contains मत (don't), so asking a price was a removal, and डालना (to put) contains ना, so "add tomatoes" removed them. Phrases of two code units or fewer, and the few in `WHOLE_WORD` ("बिल" inside "बिलकुल", "बंद" in "बंदगोभी", "వేయి" at the start of "వేయించు" — fry), must stand alone.
- **"All" means the cart only when nothing else is named.** "remove all the tomatoes", "tomato anni teesey" and "सब टमाटर हटाओ" each emptied the whole cart. Whatever survives once the verbs, "all" and the cart words are stripped is a vegetable, and that line goes instead.
- **A leading "no" and a trailing "ना" are not refusals.** "no, add two tomatoes" corrects what came before; "टमाटर डालो ना" is Hindi's polite tag. Both used to remove what they asked for. `isNegated` drops them; "ना" before the verb is still "don't".
- **A want-word beside a cooking word is a recipe question.** "I want to make sambar" answered "couldn't find make sambar". Explicit add verbs (add, veyi, डालो) still add whatever else is said.
- **A refusal is a removal.** "I do not want tomato" added two tomatoes: romanised "do" was read as the Hindi count, and a negated want as a purchase. That is the worst shape this file has — `do` is gone from the counts (Devanagari `दो` has no collision) and negation routes to removal.
- **Naming a screen is not asking to go there.** "tomato price enta" opened the price sheet instead of asking the assistant, which answers prices. Navigation needs a go-word or nothing but the tab's own name.
- **Counts are split per vegetable before they are read**, or "2 kg tomato and 1 kg onion" asks for two of a thing called "tomato 1 onion".
- **Spoken lines go into the cart through the same `handleAddToCart` a tap uses**, capped at ten packs. A second path into the cart is a second place for the pack arithmetic — a billing contract — to go wrong, and a misheard number must not fill a basket.
- **Names resolve against `browseProducts`, never the platform catalog.** The market or shop on screen is the one being quoted; resolving wider adds a line the seller cannot fill. The matching is `lib/voiceProducts.js`: every word, plurals folded on both sides, the bracketed alias and `nameTe`/`nameHi` as names of their own, fewest extra words first — a spoken "tomato" must not land on "Tomato Ketchup" while a plain Tomato row exists, nor "potato" on Sweet Potato.
- **A spoken name is resolved by `voiceProducts.js`, never by a substring test.** The old lookup used the search box's `normalize()`, which then kept `[a-z0-9]` and nothing else, so every Telugu and Hindi name became an empty string — adding by voice in either language found nothing, ever — and an empty string is inside every name, so a removal spoken in either language **deleted the first line in the cart** and said it had. `voiceProducts.js` keeps every script, and an empty name matches nothing. (Search had the same blind spot and now keeps every script too, and indexes `nameTe`/`nameHi` — see `services/search.js`; `search.test.js` pins it.)
- **The model's items are `{ name }`; the cart's are `{ text }`.** They were passed through unconverted, so every model-understood add said "couldn't find" and every model-understood removal resolved an empty name — the same first-line deletion. `routeModelGuess` converts, and is tested.
- **A turn that waits on the model must check it is still the current turn** (`turnRef`). Stop pressed while "thinking" used to be ignored: the late answer arrived and added to the cart anyway.
- **Voice changes tab through `switchTab`, the same function the bottom nav uses**, which closes the basket, product page and search first. Calling `setActiveTab` alone switched the tab *underneath* an open basket, so "go home" said "opening the home screen" and nothing visibly changed. "open my cart" opens the basket being filled — the scheduled one in scheduled shopping.
- **A question handed to the assistant is answered out loud.** The agent says nothing itself so that one voice answers, which meant that with "Read replies aloud" off (its default) nobody did. `CookingAssistant` owes a spoken reply to a spoken question (`speakFromRef`), through `services/voiceOut.js`, not `window.speechSynthesis` — the Android WebView has none. Speech carries an `owner`, and the assistant stops only its own on unmount; it used to cancel the agent's "opening your orders" as the tab change unmounted it.
- **A spoken removal can be undone from the bubble.** `removeItems` and `clearCart` return a `restore`, and the bubble shows Undo until it fades or the next turn starts. A misheard word is likeliest to cost the shopper on exactly these, and finding and re-adding a line by hand was the only way back.
- **The AI Cook mic speaks twelve languages; the app's own wording speaks three.** `src/i18n/voiceLanguages.js` (English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Gujarati, Bengali, Odia, Punjabi, Urdu) is a separate list from `LANGUAGES` in `translations.js`, because a voice language needs only a phone locale and a model instruction, while a UI language is two thousand hand-written strings. The pick is stored in `vegdrop_cook_voice_language` and sent as `context.language` to `/agent/chat`, where `server/services/agent/languages.js` (the CommonJS copy; `voiceLanguages.test.js` fails on drift) adds a LANGUAGE line asking for the native script — romanised Punjabi cannot be read by a Punjabi voice — and restating that grams stay verbatim. English adds no line. **The pick is only a starting choice**: the prompt tells the model to answer in whatever language the customer writes in or asks for — any language, not just the twelve — and to stay in a requested language until asked to change. The voice follows the reply, not the picker: `speechLanguageFor` reads the reply's script (the twelve plus speak-only Arabic, Japanese, Chinese, Korean, Russian, Thai, Greek, Hebrew, Sinhala) and picks that voice, so a reply in Tamil is read in Tamil with the picker on English. Latin-script languages other than English (French, Spanish) cannot be told apart by script and are read in the English voice. The mic cannot follow this way — a recogniser must be told its language before it hears a word — so speaking still needs the picker. Nothing here is "trained": the model already knows the languages; what limited them was our own prompt and voice choice. **Only the model path ANSWERS in these languages; the local router now READS nine of their scripts.** `server/services/agent/romanize.js` turns Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada and Malayalam into Latin before `runLocalTurn` sees the text — one table, because Unicode lays all nine on the same ISCII grid ("ka" is offset 0x15 in each) — then snaps each word to the router's own spelling by skeleton (vowel length, aspiration, doubled letters dropped), only when exactly one known word has that skeleton. Latin input passes through untouched, so the English blind sets cannot move. Rules that have each been got wrong: Hindi-family final and medial schwa is silent (मटर "matar", सरसों "sarson") — except after a virama-joined cluster, where it is spoken (পোস্ত "posto", मित्र "mitra"; an anusvara does not count, पसंद stays "pasand"); Hindi's final nasal is "n", the south's "m"; Tamil voices a stop after a nasal and not when doubled; market English in local script (వెజ్, பீன்ஸ், ऑर्डर) is a loanword table, not the grid. `test/fixtures/agentEvalsScripts.json` is the bar (zero wrong dishes, ≥95% exact) and its note records which half was held out and how it scored blind. Replies stay English, so with no `OPENAI_API_KEY` a Tamil question is understood but answered in English; `speechLanguageFor` then reads that reply in the English voice rather than handing English to a Tamil voice. **Deploy the API before the storefront**: the chat schema is `.strict()`, so a new client sending `language` to an old API is refused with 400 on every message.
- **One mic per screen.** The floating mic never shows on the AI Cook tab: that tab has its own mic beside the message box, which dictates for the shopper to check before sending, with its own language picker. So `low` ("only in the AI Cook tab") is that mic alone, and `medium`/`high` add the floating one on every other tab. Off hides both — `CookingAssistant` takes `voiceEnabled`, and used to show its mic whatever the setting said.
- `POST /api/agent/voice` gives up after `CLASSIFY_TIMEOUT_MS` and answers `chat`. There was no limit, so a slow provider left the button spinning for minutes.
- **There is no spoken list of offers, deliberately.** They change and carry conditions, and reciting them from memory is how someone is told about a discount that has expired — so a question *about* offers opens the offers screen.
- **The screen is described from app state, not from the DOM.** Reading markup answers with whatever happens to be rendered: a spinner, a toast, a list still loading. A layer open over a tab is what the shopper is looking at, so layers are checked topmost-first, and a product says its name.
- **It is a button, not a wake word.** A mic listening for its name is always on, in a pocket, among other people's conversations. One tap, one command, mic closed — and the shopper can see whether it is listening.
- **Every answer is shown as well as spoken.** `speak()` honestly fails on a phone with no voice for the language, and speech is gone the moment it is made; the bubble carries the answer and what was heard, which is the only way to tell a misheard word from a refused command.
- **The mic button renders outside every `PageTransition`** — a transform is a containing block for `position: fixed`, the same trap `LocationRequiredSheet` portals around.
- The tests assert translation **keys**, not English: the wording lives in `translations.js`, and asserting it there makes every copy edit a failing test, which teaches everyone to re-record a snapshot without reading it.

### Money

**All amounts are integer paise on the server** (`pricePaise`, `amountPaise`, `totalAmountPaise`). Rupees exist only at the API boundary and as presentation virtuals. Floats invite rounding drift that surfaces as unreconcilable balances.

**That applies inside aggregation pipelines too: sum paise, divide once.** `{ $sum: { $divide: ['$totalAmountPaise', 100] } }` turns every row into a float before adding it, so the error accumulates across every order the platform has ever taken; `{ $sum: '$totalAmountPaise' }` divided once at the response boundary is exact. `routes/markets.js` `/analytics` is the worked example — it sums `grossPaise`/`netPaise` and converts at the edge. `routes/developer.js` did the opposite in four places and was corrected.

**A rupee virtual does not survive `.lean()`.** `Product.price` and `Order.totalAmount` are virtuals over the paise fields, and `.lean()` returns plain documents with no virtuals — so `p.price` on a lean row is `undefined`, silently, and renders as a blank or a zero rather than throwing. Read the `*Paise` field and divide, or drop `.lean()`. `GET /api/developer/dump` shipped `price: undefined` and `total: undefined` for exactly this reason, in the one endpoint whose whole job is to show what is in the database.

**A quantity is a whole number of the seller's packs, and the client may only ever show a price the server will reach on its own.** `src/services/packs.mjs` is the single definition; the eight cases in `server/test/packs.test.js` are a billing contract, not a formatting one.

The rule exists because the product cards used to break it. They offered 250g/500g/750g/1kg on every product, priced the choice by dividing the pack price into a per-kilo rate, and sent none of it anywhere: checkout posts `{ productId, quantity }` and the server recomputes each line from the catalog. So the order was billed as ONE pack whatever was picked — a 250g spinach pack shown as "1kg — ₹140" was charged ₹35 and the stall was told to pack 250g. A 1kg lettuce pack shown as "250g — ₹9" was charged ₹35.

Three things follow, and each has already been got wrong:

- **Sending the weight would not have fixed it.** The server would still have to price it, and a stall cannot split a pack it bought whole. `units` is a count of packs; `quantity: line.quantity * unitsOf(line)` is what goes on the wire, in `handleCheckout` and in `catalogBasket` both — coverage has to count in the same packs checkout will, or a shop holding one pack reads as covering a line asking for four.
- **Prices are multiplied, never divided and multiplied back.** `Math.round(12 / 0.1 * 0.25)` is 30 against a true 3. `packOptions` multiplies the pack price, which is exactly the arithmetic the server does.
- **A weight in brackets after a count is not a weight.** `packGrams` matches a bare weight only, so "1 pc (approx 600g)" and "1 bunch (approx 100g)" get no size picker. The old test was `weight.includes('g') && !weight.includes('pack')`, which most of the catalog passes — that is how a single cauliflower came to be sold by the quarter-kilo, and how a bunch of coriander was priced ten times over on first paint.

**`catalogKeyOf` and `cartLineKeyOf` answer different questions and are not interchangeable.** The first is "which item is this", and is right for coverage and checkout, where a shop's listing and the catalog row it instantiates are the same produce. The second adds the size, and is what decides whether two basket lines are one row. Matching the basket on `catalogKeyOf` alone folded 1kg into an existing 250g line and dropped the choice without saying so. `handleAddToCart`, `mergeCartLines` and `handleUpdateQuantity` all have to agree, and they only do if they ask the same question.

`packs.mjs` is the only `.mjs` under `src/`, deliberately: `package.json` is `"type": "commonjs"` for the server, so Node reads a `.js` there as CommonJS and could not import it to test it. Vite resolves either extension.

Wallet balance is derived from an append-only `WalletTransaction` ledger — never a mutable field. Crediting is idempotent through a unique `idempotencyKey` (`razorpay:<paymentId>`), so a replayed verification collides on the index instead of double-crediting.

**Platform commission has exactly one source of truth: `PlatformEarning.amountPaise`.** `services/sharePolicy.js` splits an order's gross into five buckets — platform, shopkeeper, delivery, market owner, customer incentive — from the effective Mongo policy (`PlatformSharePolicy` merged with optional per-market `MarketSharePolicy`). **`STALL_COMMISSION_BPS` is bootstrap only:** `ensureGlobalPolicy()` seeds the singleton from `config.settlement.commissionBps` when no row exists (**defaults to zero**); delivery settlement reads Mongo, not the env knob. `services/settlement.js` writes each bucket to where it belongs on delivery, for market stalls and independent shops alike. **`StallEarning.commissionPaise` is NOT the platform's cut** — it is everything withheld from that seller's gross (platform, delivery, market owner and customer incentive together), so summing it double-counts the delivery rider's and market owner's own earnings as money the platform kept the moment either bps is above zero. Never re-derive commission as a percentage of sales either: the Developer Console once reported `Math.round(allTimeSales * 0.1)`, so on any deployment that had not set `STALL_COMMISSION_BPS` the operator's dashboard showed substantial revenue the platform had not taken a paisa of. A figure from the ledger is also correctly *lower* than a share of gross, because commission is earned on delivery and not on placement.

**Every state change on an order is one conditional write, never read → check → `save()`.** The rider, stall and sourcing paths always were; `PATCH /orders/:id/status` was not, and because `save()` overwrites whatever its checks did not see, a shopkeeper's cancel could land `Cancelled` over a rider's `Delivered` — refunding goods the customer had, after the shop was settled. It now guards on the status it read and answers `409 ORDER_CHANGED` when it loses; refund and restock run only for the write that landed. `test/raceConditions.test.js` pins this with `afterNextRead`, which puts the competing write inside the route's read-to-write window every run — a timing-based race test passes by luck.

**Auto-accept reserves declared stall stock before it claims** (`reserveStock` in `services/sourcing.js`). Drawing down after the claim and ignoring the result let two orders ranked against the same snapshot both auto-claim a stall's last units. A line the stock cannot cover is offered to the same stall instead, so a human decides.

Order totals are **always recomputed server-side** from the catalog. Request bodies carry only product ids and quantities; `.strict()` zod schemas reject any attempt to include `totalAmountPaise`, `status`, or `paymentStatus`.

Payment verification checks three independent things: HMAC signature, that the `PaymentIntent` belongs to *this* user, and (with live credentials) that Razorpay itself reports the payment captured for the recorded amount. A signature alone proves a payment is real, not that it is yours.

### Scheduled orders are locked off

Standing orders ship **disabled**, at the owner's request. `SCHEDULED_ORDERS_UNLOCK=1` on the API is the only switch; `config.scheduledOrdersLocked` defaults to locked, so a missing config file cannot re-enable the feature.

**A hidden tab is not a lock, and that is the whole point of where the checks are.** `services/scheduler.js` places standing orders from the sweeper on a timer, with no UI involved — so hiding the Scheduled Deliveries tab while leaving that running would keep debiting wallets on a schedule and remove the only screen that can pause or cancel it. The lock therefore lives in three places, and the UI is the least important of them:

- `routes/schedules.js` — `POST /` refuses with `403 SCHEDULES_LOCKED`, before validation or any write.
- `services/scheduler.js` — `runDueSchedules()` returns early. Rows stay `active` and untouched rather than being paused, so unlocking needs no migration; nothing fires for the locked period because anything that falls outside `GRACE_MS` is handled by the same overdue branch that covers the server having been down.
- `CustomerOrders.jsx` — the tab renders with a padlock and is not selectable.

**`GET`, `PATCH` and `DELETE` stay open deliberately.** Locking must never strand someone holding a standing order they can no longer look at or cancel; only *creating* one is refused.

The client learns the state from `features` on the session payload (`featureFlags()` in `services/authSession.js`), not from a constant of its own — two copies of one truth is how a screen ends up offering what the API then refuses. `isFeatureEnabled` answers **false for anything it has not been told about**, so a locked feature cannot flicker into view before the first refresh lands.

`test/schedules.test.js` sets `SCHEDULED_ORDERS_UNLOCK=1` at the top of the file, before requiring `./helpers`, for the reason spelled out on `test/reverseOtp.test.js`. Those tests describe machinery that has to keep working for the day the lock comes off; they are not a claim that it is switched on. `test/schedulesLocked.test.js` is the one that asserts the default.

### Server layout

`server/` is CommonJS; `src/` is ESM compiled by Vite. This split is intentional.

- `config/env.js` — validates and freezes config at load; **import it before anything reads `process.env`**
- `middleware/validate.js` — all schemas use `.strict()`, which is what blocks mass assignment
- `middleware/sanitize.js` — strips `$`-prefixed keys; written to mutate in place because Express 5 exposes `req.query` via a getter
- `db/connect.js` — `withTransaction()` degrades to non-transactional on standalone mongod (dev only; production boot refuses that topology)
- `db/migrations.js` — runs on **every boot**, before `ensureIndexes()`. Every migration in it must be idempotent and safe under two instances starting at once.

**Changing an index's options is a two-part change.** `ensureIndexes()` calls `createIndexes`, not `syncIndexes`, deliberately: a rollback to an older release must not delete indexes the newer one added. The cost is that an index whose *options* changed can never be rebuilt — MongoDB answers a same-name-different-options request with `IndexKeySpecsConflict` and keeps the old definition, silently. So redeclaring an index in a model changes nothing on a database that already has the old one; dropping it is a separate, named act, which is what `db/migrations.js` is for. Match the stale index on **key shape and options, not on name**, so the check stays idempotent once the replacement is built.

Watch for the failure mode this creates: the constraint that is actually in force is the *old* one, the app behaves as though the feature was never shipped, and the only evidence is a single `[db] index build failed for <Model>` line at boot. Tests will not save you either — `test/helpers.js` indexes a database created moments earlier, so it has no stale definitions to conflict with. A test for this class of bug has to install the old index itself first; `test/migrations.test.js` is the worked example.

Two more gotchas worth knowing:

- Mongoose's global `sanitizeFilter` is **deliberately not enabled** — it rewrites legitimate operator queries like `{ expiresAt: { $gt: now } }` into `$eq` comparisons and silently breaks them. Injection is blocked at the validation and sanitize layers instead.
- **`strictQuery` is on, so a misspelled field in a filter is silently dropped rather than failing.** `db/connect.js` sets it, and it is right to: it keeps a stray `$`-key or a client-supplied path from reaching the database. The cost is that `{ shopkeeper: id }` against a model whose field is `owner` does not error and does not match nothing — the path vanishes and what remains runs. A one-key filter becomes `{}` and matches **everything**.

  This bites hardest where a count is being used as a safety check, because both failure directions are silent and one of them is dangerous: a filter that collapses to `{}` reports entanglement that is not there (annoying), and a filter narrowed the wrong way reports none when there is some (deletes real data). It has already produced the first: an audit counting `Stall.shopkeeper` reported three stalls against every account in the database, customers included, and blocked seven correct deletions.

  Any script that decides whether to **delete** on the strength of a count must prove its filters discriminate first. `scripts/find-duplicate-accounts.js` → `assertFiltersDiscriminate()` is the pattern: query every collection for an id that cannot exist, and refuse to proceed if anything matches. It costs one round trip and catches the entire class.

  **A test that only asserts a 200 cannot see any of this, and `routes/developer.js` is the proof.** Every fault in that class needs a real row to surface: on an empty database a filter naming a field the schema does not have still returns `[]`, a `.populate()` of a non-path is never executed, and a status value outside the enum matches nothing whether it is spelled right or not. `test/developer.test.js` walked every endpoint asserting `200` and found none of eleven field-name faults, three more in `/dump`, and a `$match` on a status (`'Placed'`) that has never been an `ORDER_STATUSES` member. `test/developerConsoleData.test.js` is the companion that seeds the row first; put new assertions about that router there. `strictPopulate` is the one member of the family that *does* throw — but only once the query returns at least one document, which is the same reason.

- **A count in a heading must be a `countDocuments`, not the length of a capped page.** Reporting screens kept doing `find().limit(10)` and then putting `.length` in a title, so a triage panel quoted its own page size as the size of the problem: "10 Products Out of Stock" however many there were, and "₹X net flow across 100 recorded transactions" beside a figure aggregated over the whole ledger. Take the number from a count and the *names* from a small sample — they are two queries because they answer two questions. Where a payload really is a sample, say so in the key (`/developer/dump` returns `sampled`, not `counts`).
- `middleware/errors.js` only honours `err.statusCode` for `ApiError` (or `expose === true`). Trusting arbitrary SDK errors let the Razorpay client turn its own upstream 4xx into a client-facing 4xx, misreporting an integration failure as the caller's mistake.

### Performance

- **Bundle**: `AppRouter` lazy-loads all six entry apps; `App.jsx` lazy-loads the developer/market-owner panels. `vite.config.js` splits vendors by change cadence (`vendor-react`, `vendor-icons`, and a catch-all `vendor`) so a feature deploy invalidates only small app chunks. Customer first-load JS is ~130 KB gzip.

- **A named `manualChunks` entry is EAGER, whether or not anything eager imports it — this is the bundle trap, and it has cost real bytes twice.** `manualChunks` does not group modules, it *forces* them together; rolldown then duplicates a copy of react-dom into one of those vendor chunks for CJS interop, the eager app chunk imports react-dom from there, and the whole chunk gets a `<link rel="modulepreload">` in `dist/index.html`. A preload is a download at first paint, so the chunk is on the critical path no matter how lazily the app code reaches it.

  Measured: the unlucky chunk had become a 121 KB gzip `vendor` holding recharts and its d3 tree, so **every customer fetched the entire charting library to render a shop front with no chart on it** — first-load JS was ~228 KB gzip against the ~121 KB this file used to claim. Leaflet was one modal away from the same fate, and was in fact already being downloaded by every customer because `DeliveryLocationBar.jsx` imported `MapLocationPicker` statically.

  So the rule is: **anything large that only SOME screens need is left unassigned (`return undefined`) and made `lazy()` at every import site.** Unassigned hands placement back to the bundler, which puts a module only in the chunks that actually reach it — and it still emits a separate content-hashed chunk (`leaflet-*.js`, plus the recharts one), so the caching argument is unaffected; only the chunk's *name* changes. That pair of changes took first-load JS from ~228 KB gzip to ~130 KB.

  Currently unassigned and lazy at every call site: **Leaflet** (`MapLocationPicker`, `DeliveryRouteMap`) and **recharts** (`admin/views/DashboardOverview`, `UsageAnalytics`). If you add a rule to `manualChunks`, or a static import of one of those components, **check `dist/index.html` afterwards** — a name in that preload list is a download every customer pays for.

- **Do not add Leaflet to `index.html`.** `MapLocationPicker.jsx` imports it from npm; CDN tags were a duplicate download of an already-bundled library.
- **The splash screen is CSS and SVG, and must stay that way.** It was a 1.5 MB `public/splash.mp4` that all three apps fetched and played before their first frame — the largest asset on the critical path, spent entirely on decoration. Weight was not the only problem: muted autoplay is a request a browser may refuse (iOS low-power mode, data saver, enterprise policy), and a refused video fires no event, so `SplashScreen.jsx` needed a hard timeout purely to avoid stranding users on a frozen frame. Keyframes cannot be declined. Every `.vd-splash-*` rule in `src/index.css` states the *settled* value and each keyframe animates to it, which is what makes `prefers-reduced-motion` a single `animation: none` block — put a final value only inside a `to {}` and reduced motion will render a half-built lockup. The `.vd-splash-handoff` keyframes are the one documented exception: they run *outward*, away from the settled value, and they can only because they apply while the screen is leaving.
- **The launch screen hands a piece of its lockup to the screen that follows, rather than cutting to it.** Two handoffs, both in `src/lib/brandFlight.js`: the **wordmark** to the customer login screen, and the **droplet** to the shop's header badge. In each case both ends draw the same thing — same face, weight and tracking for the logotype; the same `VegDropMark` component for the droplet — so redrawing it at a new size and place would read as two screens that happen to share a logo. Instead the splash takes the lockup apart around the piece being carried, publishes where it was standing, and the arriving screen flies its own copy from there into place (FLIP, through the Web Animations API). Deliberately **not** `document.startViewTransition` — see the reasoning at the top of `brandFlight.js`.

  Things that are easy to get wrong here:

  - **The rect is published at the END of the splash's exit, not the start.** The home exit *moves* what it hands over: closing the plate lets the centred lockup row re-centre, which walks the droplet back to the middle of the screen. Measuring first would name a place it has since left.
  - **The flight measures a different element than it animates, on the home side.** What is published is a bare droplet; the badge is a squircle *around* one, at about two thirds the width. `options.measure` takes the size from the glyph while the badge is what moves — sound only because the two are concentric. The login side has the mirror-image trap: measuring `.si-hero-wordmark` would measure the hero's full width, so an inline-block `.si-hero-wordmark-text` wrapper exists purely to be the thing measured.
  - **The badge is drawn in layers so it can arrive undressed.** `.vd-home-mark-shell` sits *behind* the mark rather than wrapping it, which is what lets the squircle fade in over a droplet that is already fully drawn. Wrapping it would mean fading the mark too.
  - **Each exit is opt-in per launch and has to name the right screen** (`handoff`), because each ends on one bare element and only the screen expecting it has anywhere to put it. `HEADER_TABS` in `App.jsx` is part of that: three of the tabs render no header, so they have no badge to catch anything.
  - **The exit keyframes run outward**, away from the settled value — the one documented exception to the base-state invariant above, allowed because they apply only while the screen is leaving. Reduced motion declines both handoffs in JS and takes the plain fade, because a flight between two measured boxes has no resting value a stylesheet could fall back to.
  - Only the customer login has a wordmark in the DOM; the shopkeeper and delivery heroes have theirs painted into the artwork, so those apps keep the plain fade.
- **Caching**: `/api` is `Cache-Control: no-store` by default because nearly every response is identity-scoped. The public catalog opts into `public, max-age=30, stale-while-revalidate=120`. Adding a public route means opting in explicitly — never widen the default.
- **Compression**: gzip above a 1 KB threshold.

### Styling

Tailwind CSS v4 via `@tailwindcss/vite`. No `tailwind.config.js` is used or needed under v4.

### Android app (Capacitor)

`android/` is a Capacitor 8 shell. **It loads the live site (`server.url` in `capacitor.config.json`), not the bundled `dist/`**, and that is the security model talking, not laziness. The refresh token is an httpOnly `SameSite=Strict` cookie on the site's own origin; a bundled app runs at `https://localhost`, so every API call would be cross-site and the cookie would never be sent. Making that work means `SameSite=None` plus a CORS entry for a WebView origin — loosening the one cookie that holds every session. Loading the real origin keeps auth byte-for-byte identical, and every Vercel deploy updates the app with no store release.

- **Three apps, one project.** Product flavours `customer`, `shopkeeper` and `delivery` in `android/app/build.gradle` build three separately installable APKs (`com.vegdrop.app`, `com.vegdrop.shopkeeper`, `com.vegdrop.delivery`), named by `src/<flavour>/res/values/strings.xml`. All three load the same live site, for the cookie reason above; they differ only in where it starts. `generateShellCapConfigs` writes each non-customer flavour a copy of the synced `capacitor.config.json` with `server.appStartPath` = `/?shell=<role>#/<role>`, and `src/lib/appShell.js` makes `AppRouter` render that app whatever the hash says — the hash changes on every role redirect, the query survives them and reloads. **Don't hand-write a flavour's `capacitor.config.json`**: generating it from the synced file is what keeps `allowNavigation` and `server.url` identical across the three. The customer flavour keeps the old application id so existing installs update in place, and is unpinned — market owners and developers still sign in through it. One Java codebase, so a native change (`MainActivity`, the plugins) reaches all three at once. The customer app uses the VegDrop droplet icon in `src/main`. The shopkeeper and delivery apps override it in `src/<flavour>/res/mipmap-*`: a market stall drawn from `resources/app-icons/shopkeeper.svg`, and the owner's own scooter-rider logo, `resources/app-icons/delivery-source.png`, cropped to its disc. Each adaptive background colour is sampled from its logo, so the two meet without a seam.
- `dist/` is still copied in for `offline.html` (the `server.errorPath`) and its logo, nothing else.
- `allowNavigation` must list any host the app navigates to at top level; anything else opens in the system browser. Razorpay is on it.
- Location, camera and mic prompts from the page are bridged to Android runtime permissions by Capacitor, but only for permissions declared in `AndroidManifest.xml`. A new browser API needing one fails silently until it is added there.
- **Back is handled in `MainActivity`**, because Capacitor's core does not handle it at all (the App plugin does, and this app does not use it): it fell through to Android's default and closed VegDrop from every screen. It now goes back one WebView history entry while there is one — see "The back button" above.
- **Location refused or switched off is asked about by the page, and fixed by the phone.** `LocationRequiredSheet` shows once per launch ("Location permission not enabled" / "Device location is off") with *Enable device location* and *Select location manually*. Enabling calls `LocationPlugin` (`VegDropLocation`) through `window.Capacitor.nativePromise` — the bridge Capacitor injects into the live page, so no npm package is bundled (`src/services/nativeLocation.js`). The plugin asks for the permission, then shows Google's one-tap "Turn on location" (a Settings link without Play services); a permission blocked with "don't ask again" opens the app's Settings page instead. Manual opens `MapLocationPicker` in search mode (Nominatim, area or pincode, plus tap or drag the pin). `MainActivity` dispatches `vegdrop:locationon` whenever location comes back on, however it happened, and `MarketPicker` and `DeliveryLocationBar` retry on it. **Native changes like this ship only in a new APK**; a Vercel deploy does not reach them, and a page served to an older APK simply finds no plugin and treats it as a browser.
- **The app draws edge-to-edge behind a transparent status bar** (`MainActivity` + `styles.xml`), so each screen's header colour runs to the top. That relies on the site padding its top bar with `pt-safe` / `pt-safe-*` (or `var(--vd-safe-top)`) under `viewport-fit=cover`; a new top bar that skips it sits under the clock. The shop, stall, market-owner, developer and admin screens all did until December 2026 — the customer and delivery apps had been padded and the others never were. `src/lib/safeArea.test.js` fails on any `env(safe-area-inset-*)` outside the one definition; it cannot see a top bar that forgot to pad at all, which is what the CDP inset check below is for. The theme's default was an opaque dark bar.

  **Never write `env(safe-area-inset-*)` in a component — use `var(--vd-safe-top)` / `var(--vd-safe-bottom)`.** Android WebView before 140 answers 0 to `env()` even with the page drawn under the bar. Capacitor 8's `SystemBars` copes by padding the whole WebView down on those versions, which is a white strip above every screen; so it is switched off (`insetsHandling: "disable"`) and `MainActivity.watchSystemBars()` passes the insets through on every version AND writes them to `--safe-area-inset-*` on `<html>`. `src/index.css` takes `max()` of the two, so 140+ is not padded twice and a browser tab, where the property is unset, falls back to `env()`. An APK built before this still has Capacitor's padding on old WebViews, where the property reads 0 — also not padded twice. Sticky bars carry the pad themselves: sticky ignores an ancestor's padding and scrolls back under the clock.

  **Ship the website before an APK that changes inset handling.** The APK loads the live site, so a new APK in front of an old site is native passthrough with pages still reading `env()` alone — on WebView < 140 that is every header under the clock, worse than the white strip it replaced. To check a change, fake the inset in Playwright with CDP `Emulation.setSafeAreaInsetsOverride` (`top: 40`) and draw a status bar over the page; Chromium honours it under `viewport-fit=cover`.
- `allowBackup="false"` keeps the WebView's cookie store — the refresh token — out of Google cloud backups.
- **`SpeechRecognition` does not exist in Android WebView**, so every voice feature landed on the overlay's `unsupported` state inside the app while working in Chrome. `SpeechPlugin.java` (`VegDropSpeech`) is the mic the WebView lacks, and `src/services/nativeSpeech.js` wraps it in the *same interface the browser object has* — so `createSpeechRecognition()` hands back whichever one exists and no call site branches. Three things here are easy to get wrong:

  - **The plugin maps Android's error codes to the browser API's error NAMES** (`not-allowed`, `no-speech`, `network`, `aborted`). `mapSpeechError` in `services/voiceSearch.js` already turns those into overlay states, and that mapping carries detail worth not writing twice — chiefly why `network` is shown as "no speech" when the device is online.
  - **`RECORD_AUDIO` alone is not enough from Android 11.** Package visibility means `SpeechRecognizer.isRecognitionAvailable()` answers false unless the manifest `<queries>` an intent for `android.speech.RecognitionService`. The symptom is "unsupported" with the permission already granted.
  - **The permission is requested in Java, not by the page.** A WebView `getUserMedia` prompt cannot grant an Android runtime permission, so a page that asked politely would still be refused by the OS. Results arrive as plugin events rather than a resolved call, because partials keep arriving while one `start()` is still running.

  `results` is cumulative and `resultIndex` names the first changed entry, exactly as in the browser: `Header` reads the last entry and `VoiceListSession` iterates from `resultIndex`, so a shim that flattened either would look like a silent mic. `src/services/nativeSpeech.test.js` pins that shape against a fake bridge.
- Icons come from `resources/` via `npx @capacitor/assets generate --android`.

`npm run android:sync` rebuilds and syncs; `npm run android:open` opens Android Studio (needs JDK 21 + Android SDK) to build the APK/AAB.

**Neither is a laptop.** `.github/workflows/android-apk.yml` builds the three debug APKs on a runner and uploads them as `vegdrop-customer-debug-apk`, `vegdrop-shopkeeper-debug-apk` and `vegdrop-delivery-debug-apk` — run it from the Actions tab, or let a push to `main` that touches `android/`, `src/` or the Capacitor config fire it. That exists because shipping a native change otherwise depends on a working local toolchain AND a connection fast enough to fetch Gradle, the SDK and the dependencies, and both have already blocked a release here: first a Studio install that would not start, then a network that would not open a connection to `services.gradle.org` at all. It signs with the DEBUG key, deliberately — sideload-and-test and nothing more; a release build needs an upload key in repository secrets, which is a separate and deliberate step.

**Play Store builds are `.github/workflows/android-release.yml`, run by hand from the Actions tab.** It writes the upload keystore from four repository secrets (`VEGDROP_UPLOAD_KEYSTORE_BASE64`, `_STORE_PASSWORD`, `_KEY_ALIAS`, `_KEY_PASSWORD`) into a temp file, runs `bundleRelease`, and uploads one signed `.aab` per app — three Play listings, one per application id. `android/app/build.gradle` creates the `upload` signing config only when `VEGDROP_UPLOAD_STORE_FILE` is set, so local and debug builds are untouched. Three things are easy to get wrong:

- **A release build with no signing config is unsigned, silently.** The workflow therefore compares every bundle's certificate with the key's own and fails on a mismatch, and prints the SHA-256 to match against Play Console's *App integrity → Upload key certificate*.
- **The key is never generated on a runner.** The first bundle uploaded to a Play listing fixes that listing's upload key; a throwaway key minted in CI would become it the moment someone uploaded the output. (Google can reset a lost upload key under Play App Signing, but it takes days.)
- **`versionCode` is `100 + github.run_number`**, passed as `-PvegdropVersionCode`, because Play rejects any upload whose code is not higher than every earlier one for that package. The `versionCode`/`versionName` in `build.gradle` are only what a local build gets.

**Studio is not required either.** `cd android && ./gradlew assembleDebug` (`gradlew.bat` on Windows) writes one APK per app under `android/app/build/outputs/apk/<flavour>/debug/` and needs only the JDK and the SDK — which matters, because a broken Studio install otherwise blocks shipping a native change entirely. `gradle-wrapper.properties` is raised from Capacitor's generated defaults for the same reason: its 10 s `networkTimeout` is a *connect* timeout, so the first build on a slow link dies before any of the distribution arrives and reads as a broken build, and `-bin` fetches the same Gradle without the sources only an IDE reads.

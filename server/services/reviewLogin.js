'use strict';

const config = require('../config/env');
const User = require('../models/User');

/**
 * The app-store reviewer's sign-in — the account half.
 *
 * With REVIEW_LOGIN_PHONE / REVIEW_LOGIN_CODE set (config/reviewLogin.js), the
 * CUSTOMER app signs that one number in with that one fixed code, and sends no
 * message. It rides the ordinary sign-in calls — /auth/lookup, /auth/otp/start,
 * /auth/otp/verify — rather than adding an endpoint, so the reviewer sees the
 * same screens a customer does and the verify path (hashing, attempt cap,
 * single use, session) is the one already tested. Only how the code is CHOSEN
 * differs, in services/otp.js.
 *
 * What keeps a static code on a production server narrow:
 *
 *  - ONE number, and only from the customer app. The shopkeeper, delivery and
 *    admin screens never take this path, so it cannot reach a privileged role.
 *  - Only an account this module CREATED, marked `reviewAccount`. If the number
 *    already holds a customer account without the mark — a real person's, or a
 *    typo in the variable — `reviewAccount()` answers null and that number gets
 *    the ordinary flow: a real code to the real phone. Misconfiguration fails
 *    shut, never open.
 *  - The account cannot place orders (`checkout.placeOrder`), so nothing a
 *    reviewer does — or anyone who learns the code — reaches a shop or a rider.
 *  - Promoting it to any other role turns the bypass off for it: the role check
 *    below is what stops a demo login from ever becoming a staff login.
 *  - Unsetting either variable turns it all off; suspending the account in the
 *    developer console stops sign-in at verify, like any other account.
 *
 * Created on first use rather than at boot: the first thing the customer app
 * does is /auth/lookup, and an account that does not exist yet would send the
 * reviewer to the registration form, which this does not cover.
 */

/** Is this the configured review number, asked about by the customer app? */
function isReviewNumber(phone, app) {
  return Boolean(config.reviewLogin.enabled && app === 'customer' && phone === config.reviewLogin.phone);
}

/** A row the bypass may sign in: ours, and still a plain customer. */
function usable(user) {
  return Boolean(user && user.reviewAccount === true && user.role === 'customer');
}

/**
 * The review account, created if it does not exist yet.
 *
 * @returns {Promise<import('../models/User') | null>} null when the number
 *   belongs to an account this module did not create — the bypass is then off
 *   for it.
 */
async function reviewAccount() {
  const { phone } = config.reviewLogin;
  const existing = await User.findOne({ phone, role: 'customer' });
  if (existing) return usable(existing) ? existing : null;

  try {
    return await User.create({
      name: 'Play Store review',
      phone,
      role: 'customer',
      reviewAccount: true,
      phoneVerifiedAt: new Date(),
    });
  } catch (err) {
    // Two first requests at once: the unique (phone, role) index lets one
    // insert win, and the other adopts it — but only if it is ours.
    if (err?.code !== 11000) throw err;
    const raced = await User.findOne({ phone, role: 'customer' });
    return usable(raced) ? raced : null;
  }
}

module.exports = { isReviewNumber, reviewAccount };

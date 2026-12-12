'use strict';

const crypto = require('crypto');
const config = require('../config/env');
const User = require('../models/User');
const Order = require('../models/Order');
const wallet = require('./wallet');
const { ApiError } = require('../middleware/errors');

/**
 * Refer a friend: both get wallet credit when the friend's first order is
 * DELIVERED — not placed. A placed order can be cancelled for a refund, so a
 * reward at placement would be free money for anyone with two phone numbers.
 *
 * Off while REFERRAL_REWARD_PAISE is 0 (the default). The amount is read at
 * reward time, so changing it does not re-price referrals already paid.
 *
 * What this does NOT stop, stated plainly: one person with several numbers
 * referring themselves. Each extra account still has to buy and receive a
 * real order at or above the minimum basket, which is what makes that a
 * poor trade rather than an impossible one.
 */

// No 0/O/1/I/L: a code is read aloud and typed off a friend's screen.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CLAIM_WINDOW_DAYS = 30;

const rewardPaise = () => config.commerce.referralRewardPaise;
const enabled = () => rewardPaise() > 0;

function randomCode() {
  const bytes = crypto.randomBytes(6);
  let out = 'VD';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

/** This account's code, minted on first ask. Retries a rare collision. */
async function codeFor(user) {
  if (user.referralCode) return user.referralCode;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const updated = await User.findOneAndUpdate(
        { _id: user._id, referralCode: { $exists: false } },
        { $set: { referralCode: randomCode() } },
        { returnDocument: 'after' }
      );
      if (updated) return updated.referralCode;
      // Someone (another tab) minted it first.
      const fresh = await User.findById(user._id).select('referralCode').lean();
      if (fresh?.referralCode) return fresh.referralCode;
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  throw new ApiError(503, 'Could not create a referral code. Try again.', 'REFERRAL_CODE_FAILED');
}

/**
 * Whether this account may still enter a friend's code: a customer, not yet
 * referred, under 30 days old, with no order that counts. Returned to the
 * client so the invite card only offers what the server will accept.
 */
async function canClaim(user) {
  if (!enabled() || user.role !== 'customer' || user.referredBy) return false;
  const created = user.createdAt ? new Date(user.createdAt).getTime() : 0;
  if (Date.now() - created > CLAIM_WINDOW_DAYS * 24 * 3600 * 1000) return false;
  const ordered = await Order.exists({ customer: user._id, status: { $ne: 'Cancelled' } });
  return !ordered;
}

async function claim(user, rawCode) {
  if (!enabled()) throw new ApiError(404, 'Referrals are not running right now.', 'REFERRALS_OFF');
  const code = String(rawCode || '').trim().toUpperCase();
  if (!(await canClaim(user))) {
    throw new ApiError(409, 'A referral code can only be added before your first order.', 'REFERRAL_NOT_ALLOWED');
  }

  const referrer = await User.findOne({ referralCode: code }).select('_id').lean();
  // One message for "no such code" and "your own code": neither is worth
  // distinguishing, and the first would otherwise let codes be enumerated.
  if (!referrer || String(referrer._id) === String(user._id)) {
    throw new ApiError(400, 'That referral code is not valid.', 'REFERRAL_INVALID');
  }

  // Conditional on still being unreferred: a second claim from another tab
  // cannot overwrite the first.
  const set = await User.updateOne(
    { _id: user._id, referredBy: null },
    { $set: { referredBy: referrer._id, referredAt: new Date() } }
  );
  if (set.modifiedCount !== 1) {
    throw new ApiError(409, 'A referral code has already been added to this account.', 'REFERRAL_NOT_ALLOWED');
  }
  return { referred: true };
}

/**
 * Pay the referral, once, on a delivered order. Called from
 * settlement.recordDelivery, the one function every delivered path reaches.
 *
 * Idempotent twice over: each credit carries its own idempotency key, so a
 * replay collides on the ledger's unique index; and `referralRewardedAt` is
 * set only after both credits exist, so a crash between them is finished by
 * the next delivered order rather than skipped.
 */
async function rewardOnDelivery(order) {
  if (!enabled() || !order || order.status !== 'Delivered') return { rewarded: false };

  const referee = await User.findById(order.customer).select('referredBy referralRewardedAt name').lean();
  if (!referee?.referredBy || referee.referralRewardedAt) return { rewarded: false };

  const amountPaise = rewardPaise();
  const refereeId = String(referee._id);
  await wallet.credit({
    userId: referee._id,
    amountPaise,
    reason: 'promotional_credit',
    idempotencyKey: `referral:${refereeId}:referee`,
    order: order._id,
    note: 'Referral reward: your first order',
  });
  await wallet.credit({
    userId: referee.referredBy,
    amountPaise,
    reason: 'promotional_credit',
    idempotencyKey: `referral:${refereeId}:referrer`,
    order: order._id,
    note: 'Referral reward: a friend you invited got their first delivery',
  });
  await User.updateOne(
    { _id: referee._id, referralRewardedAt: null },
    { $set: { referralRewardedAt: new Date() } }
  );
  return { rewarded: true, amountPaise };
}

async function summary(user) {
  const [code, referred, rewarded, claimable] = await Promise.all([
    codeFor(user),
    User.countDocuments({ referredBy: user._id }),
    User.countDocuments({ referredBy: user._id, referralRewardedAt: { $ne: null } }),
    canClaim(user),
  ]);
  return { enabled: enabled(), rewardPaise: rewardPaise(), code, referred, rewarded, canClaim: claimable };
}

module.exports = { codeFor, claim, canClaim, rewardOnDelivery, summary, enabled };

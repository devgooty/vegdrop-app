'use strict';

const Coupon = require('../models/Coupon');
const CouponUse = require('../models/CouponUse');
const Order = require('../models/Order');
const { ApiError } = require('../middleware/errors');

/**
 * Coupons: pricing a code, claiming a use, and giving the use back.
 *
 * Three separate steps because they happen at three separate moments:
 *
 * - `quote` is a pure read, used both by the basket preview and by checkout
 *   itself, so the customer is shown exactly the discount they will get.
 * - `claim` runs inside the checkout transaction and spends a use atomically.
 * - `release` runs when the order is cancelled, so a cancelled order does not
 *   burn a once-per-customer code.
 *
 * Every refusal is a 400 with a code the client can explain. None says
 * whether a code EXISTS beyond "not valid": a guessed code and an expired
 * one read the same, so the endpoint is not a code-discovery oracle.
 */

const invalid = (message = 'That coupon code is not valid.', code = 'COUPON_INVALID') =>
  new ApiError(400, message, code);

function normaliseCode(code) {
  return String(code || '').trim().toUpperCase();
}

/** The discount a coupon gives on a basket, in paise. Never more than the basket. */
function discountFor(coupon, basketPaise) {
  let off =
    coupon.kind === 'percent'
      ? Math.floor((basketPaise * Math.min(coupon.value, 100)) / 100)
      : coupon.value;
  if (coupon.maxDiscountPaise != null) off = Math.min(off, coupon.maxDiscountPaise);
  return Math.max(0, Math.min(off, basketPaise));
}

/**
 * Check a code against this customer and basket. Returns
 * `{ coupon, discountPaise }` or throws a 400 the client can show.
 */
async function quote({ code, user, basketPaise, session = null, now = new Date() }) {
  const normalised = normaliseCode(code);
  if (!normalised) throw invalid();

  const coupon = await Coupon.findOne({ code: normalised }).session(session);
  if (!coupon || !coupon.active) throw invalid();
  if (coupon.startsAt && coupon.startsAt > now) throw invalid();
  if (coupon.endsAt && coupon.endsAt <= now) {
    throw invalid('That coupon has expired.', 'COUPON_EXPIRED');
  }
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    throw invalid('That coupon has been fully used.', 'COUPON_EXHAUSTED');
  }
  if (basketPaise < coupon.minOrderPaise) {
    throw invalid(
      `Add items worth ₹${((coupon.minOrderPaise - basketPaise) / 100).toFixed(0)} more to use this coupon.`,
      'COUPON_MIN_ORDER'
    );
  }

  const use = await CouponUse.findOne({ coupon: coupon._id, user: user._id }).session(session);
  if (use && use.count >= coupon.perUserLimit) {
    throw invalid('You have already used this coupon.', 'COUPON_ALREADY_USED');
  }

  if (coupon.firstOrderOnly) {
    // A cancelled order never happened, as far as "first order" is concerned.
    const earlier = await Order.exists({ customer: user._id, status: { $ne: 'Cancelled' } }).session(session);
    if (earlier) throw invalid('This coupon is for your first order only.', 'COUPON_FIRST_ORDER');
  }

  const discountPaise = discountFor(coupon, basketPaise);
  if (discountPaise <= 0) throw invalid();
  return { coupon, discountPaise };
}

/**
 * Spend one use of `coupon` for `user`. Both writes are conditional, so the
 * last global use and a customer's last personal use each go to exactly one
 * checkout. Runs inside the checkout transaction: if the order fails, the use
 * is rolled back with it (and on a standalone mongod, by checkout's own undo).
 */
async function claim({ coupon, user, session = null }) {
  const opts = session ? { session } : {};

  const spent = await Coupon.updateOne(
    {
      _id: coupon._id,
      active: true,
      $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
    },
    { $inc: { usedCount: 1 } },
    opts
  );
  if (spent.modifiedCount !== 1) {
    throw invalid('That coupon has been fully used.', 'COUPON_EXHAUSTED');
  }

  try {
    // Matches only while under the limit. At the limit the filter misses, the
    // upsert tries to insert a second (coupon, user) row, and the unique index
    // refuses it — which is the refusal.
    await CouponUse.findOneAndUpdate(
      { coupon: coupon._id, user: user._id, count: { $lt: coupon.perUserLimit } },
      { $inc: { count: 1 } },
      { upsert: true, ...opts }
    );
  } catch (err) {
    if (err?.code === 11000) {
      if (!session) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
      throw invalid('You have already used this coupon.', 'COUPON_ALREADY_USED');
    }
    throw err;
  }
}

/**
 * Give the use back for a cancelled order. Idempotent through the order's own
 * `couponReleasedAt`: every cancel path funnels through refundToWallet, and the
 * pending-refund sweep can call it again, so the guard is what stops one
 * cancellation returning two uses.
 */
async function release(order) {
  if (!order?.couponCode || !order.coupon) return { released: false };

  const marked = await Order.updateOne(
    { _id: order._id, coupon: order.coupon, couponReleasedAt: null },
    { $set: { couponReleasedAt: new Date() } }
  );
  if (marked.modifiedCount !== 1) return { released: false };

  await Coupon.updateOne(
    { _id: order.coupon, usedCount: { $gt: 0 } },
    { $inc: { usedCount: -1 } }
  );
  await CouponUse.updateOne(
    { coupon: order.coupon, user: order.customer, count: { $gt: 0 } },
    { $inc: { count: -1 } }
  );
  return { released: true };
}

module.exports = { quote, claim, release, discountFor, normaliseCode };

'use strict';

const mongoose = require('mongoose');

/**
 * How many times one customer has used one coupon, as a counter the limit
 * check and the increment share — see services/coupons.js `claimUse`.
 *
 * A count of redemption rows would be a read then a write: two checkouts from
 * the same customer in the same second would both see zero and both apply a
 * once-per-customer code. One document per (coupon, user), incremented under
 * `count < limit`, makes the second one fail on the unique index instead.
 */
const couponUseSchema = new mongoose.Schema(
  {
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    count: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

couponUseSchema.index({ coupon: 1, user: 1 }, { unique: true });

module.exports = mongoose.models.CouponUse || mongoose.model('CouponUse', couponUseSchema);

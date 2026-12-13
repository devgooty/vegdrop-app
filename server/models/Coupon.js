'use strict';

const mongoose = require('mongoose');

/**
 * A promo code that credits the customer's wallet, once per customer.
 *
 * Deliberately NOT a discount at checkout. A discount lowers an order's gross,
 * and gross is what services/sharePolicy.js splits between the stall, the
 * rider and the market owner — so a checkout discount quietly makes the
 * sellers pay for the platform's promotion, and changes a billing contract
 * that is pinned by tests. A wallet credit is the platform's own money
 * (ledger reason `promotional_credit`): the order is then paid in full and
 * every seller is settled exactly as before.
 *
 * `redeemedCount` is advanced by one conditional `$inc` guarded on
 * `redeemedCount < maxRedemptions`, so a code cannot be over-redeemed by
 * customers racing for the last use.
 */
const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true, minlength: 4, maxlength: 20 },
    amountPaise: { type: Number, required: true, min: 100, max: 50000 },
    maxRedemptions: { type: Number, required: true, min: 1, max: 100000 },
    redeemedCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

couponSchema.index({ code: 1 }, { unique: true });

const redemptionSchema = new mongoose.Schema(
  {
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amountPaise: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

redemptionSchema.index({ coupon: 1, user: 1 }, { unique: true });

const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);
const CouponRedemption = mongoose.models.CouponRedemption || mongoose.model('CouponRedemption', redemptionSchema);

module.exports = { Coupon, CouponRedemption };

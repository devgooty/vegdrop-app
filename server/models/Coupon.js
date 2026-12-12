'use strict';

const mongoose = require('mongoose');

/**
 * A discount code a customer types at checkout.
 *
 * Money stays integer paise, like everywhere else: `value` is a whole percent
 * for `percent` coupons and paise for `flat` ones, and `maxDiscountPaise` caps
 * a percent coupon so "50% off" cannot become ₹2,000 off a wholesale basket.
 *
 * The discount comes off the order TOTAL and is funded by the platform.
 * Settlement pays sellers on the order's lines (services/settlement.js), never
 * on `totalAmountPaise`, so a coupon never reduces what a stall or shop is
 * paid — that is a promise to sellers, not an accident of the arithmetic, and
 * it is pinned in test/coupons.test.js.
 *
 * `usedCount` is incremented in the same conditional write that checks it
 * against `usageLimit`, so two checkouts racing for the last use cannot both
 * win. Per-customer limits live in CouponUse for the same reason.
 */
const couponSchema = new mongoose.Schema(
  {
    // Stored upper-case; customers type codes in any case.
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: /^[A-Z0-9_-]{3,24}$/,
    },
    description: { type: String, trim: true, maxlength: 140, default: '' },

    kind: { type: String, required: true, enum: ['percent', 'flat'] },
    value: { type: Number, required: true, min: 1 },
    maxDiscountPaise: { type: Number, min: 0, default: null },
    // Measured on the basket (items), like the platform minimum order.
    minOrderPaise: { type: Number, min: 0, default: 0 },

    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },

    // null = unlimited.
    usageLimit: { type: Number, min: 1, default: null },
    usedCount: { type: Number, min: 0, default: 0 },
    perUserLimit: { type: Number, min: 1, default: 1 },
    firstOrderOnly: { type: Boolean, default: false },

    active: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

couponSchema.index({ code: 1 }, { unique: true });

couponSchema.methods.toAdminJSON = function toAdminJSON() {
  return {
    id: this._id.toHexString(),
    code: this.code,
    description: this.description,
    kind: this.kind,
    value: this.value,
    maxDiscount: this.maxDiscountPaise == null ? null : this.maxDiscountPaise / 100,
    minOrder: this.minOrderPaise / 100,
    startsAt: this.startsAt,
    endsAt: this.endsAt,
    usageLimit: this.usageLimit,
    usedCount: this.usedCount,
    perUserLimit: this.perUserLimit,
    firstOrderOnly: this.firstOrderOnly,
    active: this.active,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);

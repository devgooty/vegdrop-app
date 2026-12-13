'use strict';

const mongoose = require('mongoose');

/**
 * A customer's complaint about a delivered order: something missing, damaged,
 * wrong or poor. One per order (unique index on `order`), so a complaint is a
 * case to settle, not a channel to keep posting to.
 *
 * Kept off `Order` for the same reason handover codes are: the order document
 * is read by riders and stalls in many shapes, and a customer's free-text
 * note about a stall has no business riding along on those reads.
 *
 * `resolution.refundPaise` is what was actually credited, not what was asked
 * for. The credit goes through the wallet ledger with the idempotency key
 * `issue:<id>`, so resolving twice cannot pay twice even if the conditional
 * update below were bypassed.
 */

const KINDS = Object.freeze(['missing', 'damaged', 'wrong_item', 'quality', 'other']);
const STATUSES = Object.freeze(['open', 'resolved', 'rejected']);

const orderIssueSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: KINDS, required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, trim: true, maxlength: 120 },
        quantity: { type: Number, min: 1, max: 99, required: true },
        _id: false,
      },
    ],
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: STATUSES, default: 'open', index: true },
    resolution: {
      note: { type: String, trim: true, maxlength: 1000 },
      refundPaise: { type: Number, min: 0 },
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      at: { type: Date },
    },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

orderIssueSchema.index({ order: 1 }, { unique: true });

const OrderIssue = mongoose.models.OrderIssue || mongoose.model('OrderIssue', orderIssueSchema);

module.exports = OrderIssue;
module.exports.KINDS = KINDS;
module.exports.STATUSES = STATUSES;

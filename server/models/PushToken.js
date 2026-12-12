'use strict';

const mongoose = require('mongoose');

/**
 * A device that can receive order alerts. One row per FCM token.
 *
 * The token is the key, not the user: a phone that signs out of one account and
 * into another re-registers the same token, and must stop receiving the first
 * account's alerts — an upsert on `token` moves it. Tokens FCM reports as dead
 * are deleted by services/push.js; the TTL clears ones not seen for 60 days.
 */
const pushTokenSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, maxlength: 4096 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    platform: { type: String, enum: ['android', 'web'], default: 'android' },
    app: { type: String, enum: ['customer', 'shopkeeper', 'delivery'], required: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

pushTokenSchema.index({ token: 1 }, { unique: true });
pushTokenSchema.index({ user: 1 });
pushTokenSchema.index({ lastSeenAt: 1 }, { expireAfterSeconds: 60 * 24 * 3600 });

module.exports = mongoose.models.PushToken || mongoose.model('PushToken', pushTokenSchema);

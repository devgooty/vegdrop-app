'use strict';

const User = require('../models/User');
const Order = require('../models/Order');
const ScheduledOrder = require('../models/ScheduledOrder');
const RefreshToken = require('../models/RefreshToken');
const { ApiError } = require('../middleware/errors');
const { clearCustomer } = require('./agent/proposals');

// Both writers touch the same user document. A conflicting transaction retries
// against the new account state before writing any delivery details.
async function guardDeliveryWrite(id, session) {
  const result = await User.updateOne({ _id: id, status: 'active' },
    { $inc: { deliveryWriteVersion: 1 } }, { session, timestamps: false });
  if (!result.matchedCount) throw new ApiError(409, 'This account is no longer active.', 'ACCOUNT_INACTIVE');
}

async function removeCustomer(id) {
  // Never fall back to partial erasure on a standalone database.
  await User.db.transaction(async session => {
    const removed = await User.updateOne(
      { _id: id, role: 'customer', status: { $ne: 'deleted' } },
      {
        $set: { status: 'deleted', name: 'Deleted customer', phoneVerifiedAt: null },
        $unset: { phone: 1, pendingPhone: 1, email: 1, avatar: 1 },
        $inc: { tokenVersion: 1 },
      }, { session });
    if (!removed.matchedCount) throw new ApiError(409, 'Account changed. Refresh and retry.', 'ACCOUNT_CHANGED');

    const closed = ['Delivered', 'Cancelled'];
    if (await Order.exists({ customer: id, status: { $nin: closed } }).session(session)) {
      throw new ApiError(409, 'Finish or cancel active orders before deleting this account.', 'ACTIVE_ORDERS');
    }
    await Order.updateMany({ customer: id, status: { $in: closed } }, {
      $set: { customerName: 'Deleted customer', phone: 'Removed', address: 'Removed' },
      $unset: { deliveryLocation: 1 },
    }, { session });
    await ScheduledOrder.updateMany({ customer: id }, {
      $set: { status: 'cancelled', address: 'Removed' },
      $unset: { deliveryLocation: 1, lastFailure: 1 },
    }, { session });
    const now = new Date();
    await RefreshToken.updateMany({ user: id }, {
      $set: { revokedAt: now, familyRevokedAt: now, ip: null, userAgent: null },
    }, { session });
  });
  clearCustomer(id);
}

module.exports = { guardDeliveryWrite, removeCustomer };

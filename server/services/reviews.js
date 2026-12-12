'use strict';

const Order = require('../models/Order');
const User = require('../models/User');
const Market = require('../models/Market');
const { ApiError } = require('../middleware/errors');

/**
 * Stars after delivery: the customer rates who sold (the shop, or the market
 * for a market order) and who delivered.
 *
 * WRITTEN ONCE. The order's `review.at: null` is the guard of a single
 * conditional update, so two taps, two tabs, or a replayed request cannot count
 * twice. Only after that write lands are the running totals bumped, with $inc,
 * so a busy shop's average is never a read-modify-write race.
 *
 * Totals, not a list: what a customer needs from "4.6 ★ (120)" is the average
 * and how many people it is, and keeping sum/count on the rated document makes
 * that a field read on the hot path (shop cards, rider profile) instead of an
 * aggregation over every order ever placed.
 *
 * The comment is shown to the seller on the order, so it must never carry
 * anything but what the customer typed; it is length-capped and trimmed on the
 * schema.
 */
const average = (rating) =>
  rating?.count > 0 ? Math.round((rating.sum / rating.count) * 10) / 10 : null;

function summary(rating) {
  return { average: average(rating), count: rating?.count || 0 };
}

async function submitReview({ orderId, customerId, seller, rider, comment = '' }) {
  const order = await Order.findOne({ _id: orderId, customer: customerId })
    .select('status shop market assignedTo review')
    .lean();
  if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  if (order.status !== 'Delivered') {
    throw new ApiError(409, 'You can rate an order once it has been delivered.', 'NOT_DELIVERED');
  }

  const riderStars = order.assignedTo && rider ? rider : null;

  const written = await Order.findOneAndUpdate(
    { _id: order._id, customer: customerId, status: 'Delivered', 'review.at': null },
    {
      $set: {
        'review.seller': seller,
        'review.rider': riderStars,
        'review.comment': comment,
        'review.at': new Date(),
      },
    },
    { returnDocument: 'after' }
  );
  if (!written) throw new ApiError(409, 'You have already rated this order.', 'ALREADY_REVIEWED');

  if (order.shop) {
    await User.updateOne(
      { _id: order.shop },
      { $inc: { 'shop.rating.sum': seller, 'shop.rating.count': 1 } }
    );
  } else if (order.market) {
    await Market.updateOne({ _id: order.market }, { $inc: { 'rating.sum': seller, 'rating.count': 1 } });
  }
  if (riderStars) {
    await User.updateOne(
      { _id: order.assignedTo },
      { $inc: { 'rider.rating.sum': riderStars, 'rider.rating.count': 1 } }
    );
  }
  return written;
}

module.exports = { submitReview, summary, average };

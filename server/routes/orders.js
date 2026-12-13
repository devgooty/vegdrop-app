'use strict';

const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Market = require('../models/Market');
const Stall = require('../models/Stall');
const User = require('../models/User');
const OrderIssue = require('../models/OrderIssue');
const wallet = require('../services/wallet');
const config = require('../config/env');
const { withTransaction } = require('../db/connect');
const { ApiError } = require('../middleware/errors');
const { validate, z, fields } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  pickupVerifyLimiter,
  deliveryVerifyLimiter,
  handoverReissueLimiter,
} = require('../middleware/rateLimit');
const sourcing = require('../services/sourcing');
const checkout = require('../services/checkout');
const settlement = require('../services/settlement');
const dispatch = require('../services/dispatch');
const handover = require('../services/handover');
const { mayTakeWork } = require('../services/riderApproval');
const { CANCELLABLE_BY_CUSTOMER, CANCELLABLE_BY_STAFF, transitionTo } = require('../utils/orderStatus');
const { requirePhotoDataUri } = require('../services/imagePayload');
const media = require('../services/cloudinary');

const router = express.Router();
const photoBody = express.json({ limit: '1mb' });

/**
 * Which roles may drive which status transition. Enforced in addition to the
 * transition graph on the model, so a delivery agent cannot mark an order
 * Preparing and a customer cannot mark their own order Delivered.
 *
 * This governs LEGACY (marketless) orders only. A market order's status is
 * derived from its fulfillment state and is never pushed by hand — see the
 * guard in PATCH /:id/status.
 */
const TRANSITION_PERMISSIONS = {
  Preparing: ['shopkeeper', 'market_owner', 'developer'],
  'Out for Delivery': ['shopkeeper', 'market_owner', 'developer'],
  Delivered: ['delivery', 'market_owner', 'developer'],
  Cancelled: ['customer', 'shopkeeper', 'market_owner', 'developer'],
};

/** Matches no document. Used when a caller has no scope at all. */
const MATCH_NOTHING = { _id: null };

/**
 * Restrict the query to what this caller is allowed to see.
 *
 * Async because a shopkeeper's scope depends on which stall they run, which is
 * a lookup. Every caller must await it.
 */
async function visibilityFilter(user) {
  if (user.role === 'developer') return {};

  /**
   * A market owner sees their own markets and nothing else.
   *
   * This used to return `{}` — every order in the system, with the customer's
   * name, phone and address on all of them. That was defensible only while
   * `market_owner` meant "administrator"; now that Market carries an `owner` and
   * anyone running a market holds the role, it is the same competitor-to-
   * competitor leak the shopkeeper branch below was scoped to close.
   *
   * Owning no market means seeing no orders. Deliberately not falling back to
   * the marketless legacy filter used below: an operator with nothing to run has
   * no claim on orders that merely happen to predate markets.
   */
  if (user.role === 'market_owner') {
    const owned = await Market.find({ owner: user._id }).select('_id').lean();
    if (owned.length === 0) return { _id: null };
    return { market: { $in: owned.map((m) => m._id) } };
  }

  /**
   * A shopkeeper used to fall into a blanket staff bucket that returned `{}` —
   * every order in the system, including the name, phone and address on orders
   * belonging to a market they have nothing to do with. Once there is more than
   * one market that is a straightforward data leak between competitors.
   *
   * Scoped now to three things: live offers in their own market that they could
   * still accept, anything they hold a line on, and the legacy marketless
   * orders that the current single-shop flow depends on.
   */
  if (user.role === 'shopkeeper') {
    const stall = await Stall.findOne({ owner: user._id, isActive: true, status: 'approved' })
      .select('_id market')
      .lean();

    /**
     * `{ market: null, shop: null }` is the legacy pool: orders placed before a
     * customer could name a seller. It stays shared by every shopkeeper because
     * that is what the original single-shop flow depends on, and `{ shop: null }`
     * matches documents written before the field existed, so nothing needs a
     * backfill.
     *
     * Narrowing it from a bare `{ market: null }` is what stops one independent
     * shop reading another's orders: without the extra clause, every order
     * addressed to a specific shop would also land in every other stall-less
     * shopkeeper's list.
     *
     * This clause can be dropped entirely once every client path sends either a
     * marketId or a shopId and any remaining legacy orders are closed out.
     */
    const legacyPool = { market: null, shop: null };

    // No stall: their own shop's orders, plus the legacy pool.
    if (!stall) return { $or: [{ shop: user._id }, legacyPool] };

    return {
      $or: [
        /**
         * Live sourcing in my market — but only what is actually addressed to
         * me, or has fallen through to the market-wide pool.
         *
         * This used to be every sourcing order in the market. Narrowing it is
         * what makes the ranked cascade real rather than advisory: a stall that
         * can see an order can also claim from it, so an unscoped clause here
         * would let any stall take lines that were offered to a better-ranked
         * one, and the ranking would decide nothing.
         */
        {
          market: stall.market,
          'fulfillment.status': 'sourcing',
          $or: [
            { 'items.offer.stall': stall._id },
            { 'fulfillment.stallOffer.openPool': true },
          ],
        },
        { 'items.claim.stall': stall._id },
        legacyPool,
      ],
    };
  }

  if (user.role === 'delivery') {
    /**
     * An agent sees their own assignments plus what they may still take.
     *
     * The previous filter matched every order in Preparing/Out for Delivery
     * regardless of assignment, which exposed the customer name, phone and
     * address on another agent's active delivery — and, because the status
     * handler never checked `assignedTo`, let any agent mark it Delivered.
     *
     * The two market branches matter: during a rider offer `assignedTo` is
     * still null, so without them the rider we just picked could never actually
     * see the order we are offering them.
     *
     * Every pool clause is conditional on approval, mirroring GET /rider/orders:
     * an unapproved rider may not accept or claim anything, so listing the pool
     * to them would only advertise work they cannot take — and hand them the
     * customer's name, phone and address on orders they hold no relationship
     * to. Their own assignments stay visible unconditionally, so a rider whose
     * approval is withdrawn mid-delivery can still finish the job they hold.
     */
    const approved = await mayTakeWork(user);
    return {
      $or: [
        { assignedTo: user._id },
        ...(approved
          ? [
              {
                'fulfillment.riderOffer.rider': user._id,
                'fulfillment.riderOffer.expiresAt': { $gt: new Date() },
              },
              { assignedTo: null, 'fulfillment.riderOffer.openPool': true },
              /**
               * Legacy marketless orders keep the original unclaimed-pool
               * behaviour.
               *
               * Deliberately NOT narrowed by `shop`, unlike the shopkeeper
               * branch above: an independent shop has no market, so the
               * dispatch cascade — which picks the rider nearest a market —
               * has no origin to work from. The open pool is how a shop order
               * reaches a rider at all.
               */
              { assignedTo: null, market: null, status: { $in: ['Preparing', 'Out for Delivery'] } },
            ]
          : []),
      ],
    };
  }

  return { customer: user._id };
}

/**
 * Strip the customer's identity from an order before a shopkeeper sees it.
 *
 * `visibilityFilter` above decides WHICH orders each role may read; this decides
 * which FIELDS. A shopkeeper passed the filter and then received the whole
 * document — name, phone, delivery address, and the delivery coordinates.
 *
 * The market stall side never had this problem, because routes/stalls.js
 * projects a narrow shape by hand and deliberately never includes the customer:
 * a stall is being asked "can you supply 2kg of tomatoes", and the name, phone
 * and address belong to the rider's job. An independent shop is in exactly the
 * same position — it packs, and a rider carries — so the same rule applies. It
 * simply reached the customer through a different route, which is why it was
 * missed.
 *
 * Only `shopkeeper` is redacted. A delivery agent needs all of it to find the
 * door; a customer is reading their own order; `market_owner` and `developer`
 * are operator roles already scoped by the filter above.
 */
/*
 * There is no code to strip here any more. Handover codes live in
 * models/OrderHandover.js and are only ever returned by the holder-scoped
 * `/:id/pickup-code` and `/:id/delivery-code` routes below - never on an order
 * payload, which is how they stay out of every raw `order.toJSON()` this
 * router and routes/rider.js hand to a rider.
 */
function redactForViewer(order, user) {
  if (user.role !== 'shopkeeper') return order;

  const {
    customerName: _name,
    phone: _phone,
    address: _address,
    // The customer's home as a coordinate pair — identifying on its own, and a
    // shopkeeper has no use for it.
    deliveryLocation: _location,
    ...rest
  } = order;

  return rest;
}

/**
 * Once a rider has actively accepted an independent-shop pickup, both the
 * shopkeeper and the customer have a real reason to know who is coming — the
 * shopkeeper to expect them at the counter, the customer to expect the knock.
 * Before that moment there is nothing to show: a rider merely picked as
 * "nearest" has not agreed to anything yet.
 *
 * Runs after `redactForViewer`, on the shaped list, so it never has to repeat
 * that function's role checks.
 */
async function attachRiderContact(shapedOrders, viewerRole) {
  if (viewerRole !== 'shopkeeper' && viewerRole !== 'customer') return shapedOrders;

  const riderIds = shapedOrders
    .filter((o) => o.assignedTo && o.riderAcceptedAt)
    .map((o) => o.assignedTo);
  if (riderIds.length === 0) return shapedOrders;

  const riders = await User.find({ _id: { $in: riderIds } }).select('name phone').lean();
  const byId = new Map(riders.map((r) => [String(r._id), r]));

  return shapedOrders.map((o) => {
    if (!o.assignedTo || !o.riderAcceptedAt) return o;
    const rider = byId.get(String(o.assignedTo));
    return rider ? { ...o, riderName: rider.name, riderPhone: rider.phone } : o;
  });
}

/**
 * Once a delivery agent has accepted a shop pickup, they need to physically
 * get to the shop before they can get to the customer — but the order only
 * ever carried the customer's drop-off point. Without this, the app's only
 * "Navigate" button pointed a rider heading to collect an order at the door
 * they are meant to deliver it to, not the shop holding it.
 *
 * Read live off the shopkeeper's own profile rather than snapshotted at order
 * time, so it follows if the shopkeeper corrects a pin later. Gated the same
 * way `attachRiderContact` gates rider contact details — only once accepted,
 * since that is the only moment the UI has a use for it.
 */
async function attachShopLocation(shapedOrders, viewerRole) {
  if (viewerRole !== 'delivery') return shapedOrders;

  const shopIds = shapedOrders
    .filter((o) => o.shop && o.assignedTo && o.riderAcceptedAt)
    .map((o) => o.shop);
  if (shopIds.length === 0) return shapedOrders;

  const shops = await User.find({ _id: { $in: shopIds } }).select('phone shop.address shop.location').lean();
  const byId = new Map(shops.map((s) => [String(s._id), s]));

  return shapedOrders.map((o) => {
    if (!o.shop || !o.assignedTo || !o.riderAcceptedAt) return o;
    const shop = byId.get(String(o.shop));
    if (!shop?.shop) return o;
    return {
      ...o,
      shopAddress: shop.shop.address || null,
      shopLat: shop.shop.location?.coordinates?.[1] ?? null,
      shopLng: shop.shop.location?.coordinates?.[0] ?? null,
      shopPhone: shop.phone || null,
    };
  });
}

router.get(
  '/',
  requireAuth,
  validate({
    query: z
      .object({
        status: z.enum(Order.ORDER_STATUSES).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(50),
      })
      .strict(),
  }),
  async (req, res) => {
    const { status, limit } = req.valid.query;

    const filter = await visibilityFilter(req.user);
    if (status) filter.status = status;

    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(limit);
    const shaped = orders.map((o) => redactForViewer(o.toJSON(), req.user));
    const withRider = await attachRiderContact(shaped, req.user.role);
    return res.json({ data: await attachShopLocation(withRider, req.user.role) });
  }
);

router.get(
  '/:id',
  requireAuth,
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const order = await Order.findOne({ _id: req.valid.params.id, ...(await visibilityFilter(req.user)) });
    // 404 rather than 403 so order ids are not probeable.
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
    const [withRider] = await attachRiderContact([redactForViewer(order.toJSON(), req.user)], req.user.role);
    const [shaped] = await attachShopLocation([withRider], req.user.role);
    return res.json({ data: shaped });
  }
);

/**
 * Rate a delivered order — once, by the customer who received it.
 *
 * One conditional update: own order, Delivered, and not yet rated. A double tap
 * or a replay finds nothing to update and is told so rather than rating twice.
 * The stars are then added to each product's counters with an aggregation-
 * pipeline update, so `rating` is recomputed from the stored sum and count in
 * the same write and can never drift from them. These are the ONLY numbers
 * behind the stars customers see — see Product.rating.
 */
router.post(
  '/:id/rating',
  requireAuth,
  requireRole('customer'),
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z
      .object({
        stars: z.number().int().min(1).max(5),
        comment: z.string().trim().max(500).optional(),
      })
      .strict(),
  }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { stars, comment = '' } = req.valid.body;

    const order = await Order.findOneAndUpdate(
      { _id: id, customer: req.user._id, status: 'Delivered', 'rating.stars': { $exists: false } },
      { $set: { rating: { stars, comment, at: new Date() } } },
      { returnDocument: 'after' }
    );

    if (!order) {
      const existing = await Order.findOne({ _id: id, customer: req.user._id }).select('status rating').lean();
      if (!existing) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
      if (existing.rating?.stars) throw new ApiError(409, 'You already rated this order.', 'ALREADY_RATED');
      throw new ApiError(409, 'You can rate an order once it is delivered.', 'NOT_DELIVERED');
    }

    const productIds = [...new Set(order.items.map((item) => String(item.product)))];
    if (productIds.length > 0) {
      await Product.updateMany({ _id: { $in: productIds } }, [
        {
          $set: {
            ratingSum: { $add: [{ $ifNull: ['$ratingSum', 0] }, stars] },
            ratingCount: { $add: [{ $ifNull: ['$ratingCount', 0] }, 1] },
          },
        },
        {
          $set: {
            rating: { $round: [{ $divide: ['$ratingSum', '$ratingCount'] }, 1] },
            reviews: '$ratingCount',
          },
        },
      ], { updatePipeline: true });
    }

    return res.json({ data: { rating: order.rating } });
  }
);

/**
 * When the order was delivered: the last `Delivered` entry in its history,
 * which every delivery path writes (services/dispatch.js), falling back to
 * `updatedAt` for an order that predates that history.
 */
function deliveredAtOf(order) {
  const entries = (order.statusHistory || []).filter((h) => h.status === 'Delivered');
  return entries.length > 0 ? new Date(entries[entries.length - 1].at) : new Date(order.updatedAt);
}

function issueView(issue) {
  if (!issue) return null;
  return {
    id: String(issue._id),
    kind: issue.kind,
    note: issue.note,
    items: issue.items || [],
    status: issue.status,
    createdAt: issue.createdAt,
    resolution: issue.status === 'open' ? null : {
      note: issue.resolution?.note || '',
      refund: (issue.resolution?.refundPaise || 0) / 100,
      at: issue.resolution?.at || null,
    },
  };
}

/**
 * Report a problem with a delivered order.
 *
 * Customer only, own order, delivered, inside `ISSUE_WINDOW_MS` of delivery —
 * a complaint about produce a week later cannot be checked against anything.
 * One report per order, enforced by the unique index rather than a read first,
 * so two taps racing still file one. Items named must be lines of this order,
 * at no more than the quantity bought.
 */
const ISSUE_WINDOW_MS = 48 * 60 * 60 * 1000;

router.post(
  '/:id/issue',
  requireAuth,
  requireRole('customer'),
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z
      .object({
        kind: z.enum(OrderIssue.KINDS),
        note: z.string().trim().max(1000).optional(),
        items: z
          .array(z.object({ productId: fields.objectId, quantity: z.number().int().min(1).max(99) }).strict())
          .max(50)
          .optional(),
      })
      .strict(),
  }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { kind, note = '', items = [] } = req.valid.body;

    const order = await Order.findOne({ _id: id, customer: req.user._id })
      .select('status statusHistory updatedAt items')
      .lean();
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
    if (order.status !== 'Delivered') {
      throw new ApiError(409, 'You can report a problem once the order is delivered.', 'NOT_DELIVERED');
    }
    if (Date.now() - deliveredAtOf(order).getTime() > ISSUE_WINDOW_MS) {
      throw new ApiError(409, 'Problems can be reported within 48 hours of delivery.', 'ISSUE_WINDOW_CLOSED');
    }
    if (kind === 'other' && !note) {
      throw new ApiError(400, 'Tell us what went wrong.', 'NOTE_REQUIRED');
    }

    const lines = new Map(order.items.map((line) => [String(line.product), line]));
    const named = [];
    for (const item of items) {
      const line = lines.get(item.productId);
      if (!line || item.quantity > line.quantity) {
        throw new ApiError(400, 'That item is not part of this order.', 'ITEM_NOT_IN_ORDER');
      }
      named.push({ product: line.product, name: line.name, quantity: item.quantity });
    }

    try {
      const issue = await OrderIssue.create({ order: order._id, customer: req.user._id, kind, note, items: named });
      return res.status(201).json({ data: { issue: issueView(issue) } });
    } catch (err) {
      if (err?.code === 11000) throw new ApiError(409, 'You already reported a problem with this order.', 'ALREADY_REPORTED');
      throw err;
    }
  }
);

router.get(
  '/:id/issue',
  requireAuth,
  requireRole('customer'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const issue = await OrderIssue.findOne({ order: req.valid.params.id, customer: req.user._id }).lean();
    return res.json({ data: { issue: issueView(issue) } });
  }
);

/**
 * Create an order.
 *
 * The client sends only product ids and quantities. Every price, line total, fee
 * and grand total is recomputed here from the catalog — the previous
 * implementation did `new Order(req.body)`, which let a caller set their own
 * totalAmount, status, and paymentStatus.
 */
router.post(
  '/',
  requireAuth,
  requireRole('customer', 'developer'),
  validate({
    body: z
      .object({
        items: z
          .array(
            z.object({ productId: fields.objectId, quantity: z.number().int().min(1).max(99) }).strict()
          )
          .min(1)
          .max(50),
        address: fields.nonEmptyString(500),
        paymentMethod: z.enum(['wallet', 'cod']),
        // razorpay is not accepted here: those orders are created only after a
        // verified payment, via the wallet top-up flow.

        /**
         * Which market to buy from. Optional, and that is what makes this whole
         * feature additive: omit it and the order behaves exactly as it always
         * has — one flat catalog, one implicit shop, Pending until a shopkeeper
         * accepts. Supply it and the order is offered to that market's stalls.
         */
        marketId: fields.objectId.optional(),

        /**
         * Which independent shop to buy from — a shopkeeper's own user id, since
         * a shop outside any market cannot be a stall.
         *
         * Mutually exclusive with marketId: an order has one seller. Omit both
         * and this is still the legacy marketless order, unchanged.
         */
        shopId: fields.objectId.optional(),

        // Where it is going. Used to find the next nearest market if the first
        // one cannot fill the order. The customer app has had these in local
        // storage all along and simply never sent them.
        lat: z.number().min(-90).max(90).optional(),
        lng: z.number().min(-180).max(180).optional(),
      })
      .strict(),
  }),
  async (req, res) => {
    /**
     * The whole of this handler lives in services/checkout.js — including the
     * independent-shop resolution, the market price-sheet lookup, the stock
     * claims, and the first round of stall offers.
     *
     * Recurring deliveries place the same order without a request to carry
     * it, and a second implementation of pricing, stock claiming, delivery
     * fees and wallet debiting would drift from this one the first time
     * either changed. One path, two callers.
     */
    const order = await checkout.placeOrder({ user: req.user, ...req.valid.body });
    return res.status(201).json({ data: order.toJSON() });
  }
);

/**
 * Cancel a market order.
 *
 * Split out because it cannot be a read-modify-`save()` like the legacy path.
 * The sweeper and the stall claim route are both writing to this document
 * concurrently, and `save()` would write back whatever `fulfillment.status` was
 * read before those landed — silently resurrecting an order the sweeper had
 * just failed, or unlocking one a stall had just locked.
 *
 * So the state change is one conditional update, and the states it will accept
 * are the guard. A customer past the lock matches nothing and gets a clean 409.
 */
async function cancelMarketOrder({ req, res, order }) {
  const isCustomer = req.user.role === 'customer';

  if (isCustomer && order.customer.toString() !== req.user._id.toHexString()) {
    throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  }

  /**
   * "Staff" here means the market's operator, never a stall.
   *
   * `TRANSITION_PERMISSIONS.Cancelled` includes `shopkeeper` for the LEGACY
   * single-shop flow, where the shop cancelling its own order is legitimate —
   * but a market order reaches this function through that same permission
   * list, and a shopkeeper's visibility includes any order they hold one
   * claimed line on, plus every open-pool sourcing order in their market. Left
   * unnarrowed, a stall supplying one line of a four-stall order could kill
   * the WHOLE order mid-packing: full customer refund, three other stalls'
   * committed produce released, with `statusHistory.by` the only trace. A
   * stall that cannot supply its line has its own vocabulary (declining the
   * offer, short-packing into partial_review); closing the entire order
   * belongs to the people accountable for the whole of it. The market owner's
   * `visibilityFilter` scope means they can only reach their own markets'
   * orders here.
   */
  if (!isCustomer && !['market_owner', 'developer'].includes(req.user.role)) {
    throw new ApiError(
      403,
      'Only the customer or the market office can cancel a market order.',
      'FORBIDDEN'
    );
  }

  const allowedStates = isCustomer ? CANCELLABLE_BY_CUSTOMER : CANCELLABLE_BY_STAFF;
  const now = new Date();

  /**
   * The state change comes FIRST, and its guard decides everything after it.
   *
   * This used to refund before the update, reasoning that a lost race would be
   * replayed by whoever won. That holds only when the update is certain to
   * match something. It is not: `allowedStates` stops at `sourcing` for a
   * customer, so cancelling an order that has already locked — or been
   * delivered — matched nothing and threw 409 with the credit already written.
   * The customer kept the money and the groceries, on every attempt, for the
   * price of tapping cancel late.
   *
   * Refunding only once this update has actually matched makes the 409 path
   * cost nothing, and leaves a crash between the two as the sole failure mode —
   * see refundToWallet, and sweepPendingRefunds which cleans up after it.
   */
  const cancelled = await Order.findOneAndUpdate(
    { _id: order._id, 'fulfillment.status': { $in: allowedStates } },
    {
      $set: transitionTo('cancelled'),
      $push: {
        statusHistory: { status: 'Cancelled', at: now, by: req.user._id },
        'fulfillment.events': {
          $each: [{ at: now, type: 'cancelled', note: isCustomer ? 'by customer' : 'by staff' }],
          $slice: -50,
        },
      },
    },
    { returnDocument: 'after' }
  );

  if (!cancelled) {
    throw new ApiError(
      409,
      'This order is already being packed and can no longer be cancelled.',
      'ORDER_LOCKED'
    );
  }

  await sourcing.refundToWallet(cancelled);

  // Hand the produce back: stall queues shrink, and the catalog is restocked.
  await sourcing.releaseClaims(cancelled);
  await Promise.all(
    cancelled.items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }).catch(() => {})
    )
  );

  return res.json({ data: redactForViewer(cancelled.toJSON(), req.user) });
}

// ---------------------------------------------------------------------------
// "Only some of your items are available"
// ---------------------------------------------------------------------------

/**
 * Resolve an order parked in `partial_review` for the customer who placed it.
 *
 * Staff are deliberately excluded. This is a question about whether a smaller
 * basket is still worth buying, and only the person paying can answer it — a
 * market owner tapping "continue" on someone else's behalf would be committing
 * them to a purchase they did not agree to.
 */
async function loadPartialOrder(req) {
  const order = await Order.findOne({
    _id: req.valid.params.id,
    customer: req.user._id,
  }).select('_id fulfillment.status');

  if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');

  if (order.fulfillment?.status !== 'partial_review') {
    throw new ApiError(
      409,
      'This order is no longer waiting on your decision.',
      'NOT_PARTIAL'
    );
  }

  return order;
}

/**
 * Send what is available. The rest is dropped and refunded.
 *
 * The same call the sweeper makes when the customer never answers, so there is
 * exactly one implementation of "settle a partial order" and no chance of the
 * timeout path and the button path disagreeing about the money.
 */
router.post(
  '/:id/partial/accept',
  requireAuth,
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const order = await loadPartialOrder(req);
    const result = await sourcing.acceptPartial(order._id, req.user._id);

    if (!result.accepted) {
      throw new ApiError(409, 'This order is no longer waiting on your decision.', result.reason);
    }

    return res.json({
      data: {
        ...result.order.toJSON(),
        refundPaise: result.refundPaise,
        droppedCount: result.dropped,
      },
    });
  }
);

/**
 * Look somewhere else instead.
 *
 * Everything claimed here is handed back, so the stalls holding produce for
 * this order are released rather than left waiting on a customer who has moved
 * on. Fails cleanly when there is no other market to try — the honest answer at
 * that point is that continuing or cancelling are the only options left.
 */
router.post(
  '/:id/partial/retry',
  requireAuth,
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const order = await loadPartialOrder(req);
    const result = await sourcing.retryPartial(order._id);

    if (!result.retried) {
      const message =
        result.reason === 'NO_MARKET' || result.reason === 'NO_ATTEMPTS_LEFT'
          ? 'No other market nearby can fill the rest of this order.'
          : 'This order is no longer waiting on your decision.';
      throw new ApiError(409, message, result.reason);
    }

    return res.json({ data: result.order.toJSON() });
  }
);

router.patch(
  '/:id/status',
  requireAuth,
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z.object({ status: z.enum(Order.ORDER_STATUSES) }).strict(),
  }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { status } = req.valid.body;

    const allowedRoles = TRANSITION_PERMISSIONS[status] || [];
    if (!allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, `Your role cannot move an order to ${status}.`, 'FORBIDDEN');
    }

    const order = await Order.findOne({ _id: id, ...(await visibilityFilter(req.user)) });
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');

    /**
     * A market order's coarse status is DERIVED, never pushed.
     *
     * Left open, this endpoint was a way to corrupt the sourcing engine: a
     * shopkeeper could move an order to `Preparing` while stalls were still
     * racing to claim it. The customer would see "Preparing", lose the ability
     * to cancel, and no stall would have committed to anything — the coarse
     * status simply lied.
     *
     * Cancelling is the one thing that still belongs here, because it is a
     * decision about the order rather than a step in fulfilling it. Everything
     * else on a market order happens through the stall and rider routes.
     */
    if (order.market && status !== 'Cancelled') {
      throw new ApiError(
        409,
        'This order is fulfilled by a market. Its status follows the stalls and the rider, and cannot be set by hand.',
        'MARKET_ORDER_IMMUTABLE'
      );
    }

    if (order.market && status === 'Cancelled') {
      return cancelMarketOrder({ req, res, order });
    }

    /**
     * A shopkeeper may only drive an order addressed to their own shop.
     *
     * Same shape and same reasoning as the delivery check below: the visibility
     * filter already hides a competitor's order, but the consequence of getting
     * it wrong is one shopkeeper running another's order and, for a COD one,
     * flipping it to paid. Orders with no shop are the legacy pool, which every
     * shopkeeper is still allowed to work.
     */
    if (req.user.role === 'shopkeeper' && order.shop) {
      if (order.shop.toString() !== req.user._id.toHexString()) {
        throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
      }
    }

    /**
     * Neither handover can be pushed by hand. A shop order leaves `Preparing`
     * only when the rider types the shop's code (POST /:id/verify-pickup), and a
     * marketless order reaches `Delivered` only when the rider types the
     * customer's code (POST /:id/verify-delivery).
     *
     * This used to be scoped to shop orders whose rider had tapped accept, which
     * left an order taken from the open pool through /claim movable by hand with
     * no code at all. It is now every shop order, because the code no longer
     * depends on how the rider arrived: it belongs to the shop from the moment
     * the order is accepted.
     *
     * `developer` is the one exception, and deliberately so. A customer whose
     * phone has died at the door, or a shopkeeper who cannot open the app, would
     * otherwise strand an order with the goods already in someone's hands, and
     * the first stuck order would become a request to weaken the gate. The
     * override is attributed like every other transition - `statusHistory.by`
     * records who used it.
     */
    const override = req.user.role === 'developer';
    if (!override && order.shop && status === 'Out for Delivery') {
      throw new ApiError(
        409,
        "The rider confirms pickup by entering the code shown on this order. Read it to them at the counter.",
        'PICKUP_CODE_REQUIRED'
      );
    }
    if (!override && status === 'Delivered') {
      throw new ApiError(
        409,
        "Ask the customer for the delivery code shown in their app, and enter it to complete this order.",
        'DELIVERY_CODE_REQUIRED'
      );
    }

    /**
     * A delivery agent may only complete an order that is theirs.
     *
     * The visibility filter above already hides another agent's assignment, so
     * this is defence in depth — but it belongs at the call site, because the
     * consequence of getting it wrong is one agent closing another's delivery
     * and, for a COD order, flipping it to paid.
     */
    // Completing an unclaimed order claims it, so the record shows who did.
    let claimsAssignment = false;
    if (req.user.role === 'delivery') {
      const assignee = order.assignedTo ? order.assignedTo.toString() : null;
      if (assignee && assignee !== req.user._id.toHexString()) {
        throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
      }
      claimsAssignment = !assignee;
    }

    // A customer may only cancel their own order, and only before preparation.
    if (req.user.role === 'customer') {
      if (order.customer.toString() !== req.user._id.toHexString()) {
        throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
      }
      if (status !== 'Cancelled' || order.status !== 'Pending') {
        throw new ApiError(409, 'This order can no longer be cancelled.', 'INVALID_TRANSITION');
      }
    }

    if (!Order.canTransition(order.status, status)) {
      throw new ApiError(
        409,
        `An order cannot move from ${order.status} to ${status}.`,
        'INVALID_TRANSITION'
      );
    }

    // NOTE: there was an auto-assign branch here for a `delivery` caller moving
    // an order to 'Out for Delivery'. It was unreachable — that transition is
    // restricted to staff by TRANSITION_PERMISSIONS above — and assignment is
    // now handled by /claim and by the Delivered branch.

    /**
     * The transition is ONE conditional write, guarded on the status every
     * check above was made against.
     *
     * It used to be read → check → `order.save()`, and save() overwrites
     * whatever the checks did not see. The rider's routes (services/dispatch.js)
     * all write conditionally, so this was the one writer that could clobber
     * them: a shopkeeper cancelling an Out for Delivery order while the rider
     * typed the customer's code saved `Cancelled` over `Delivered` — refunding
     * the customer for goods they had, after the shop had already been settled.
     * A customer cancel racing a shopkeeper accept refunded the wallet and then
     * let the order proceed to delivery. Two concurrent cancels restocked twice.
     *
     * Now whoever writes second matches nothing and gets a 409, and the refund
     * and restock run only for the request whose write actually landed — the
     * same shape as cancelMarketOrder above.
     */
    const now = new Date();
    const changed = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status,
        ...(claimsAssignment ? { assignedTo: null } : {}),
      },
      {
        $set: {
          status,
          ...(claimsAssignment ? { assignedTo: req.user._id } : {}),
          ...(status === 'Delivered' && order.paymentMethod === 'cod' ? { paymentStatus: 'paid' } : {}),
        },
        $push: { statusHistory: { status, at: now, by: req.user._id } },
      },
      { returnDocument: 'after' }
    );

    if (!changed) {
      throw new ApiError(
        409,
        'This order was updated by someone else just now. Refresh to see where it stands.',
        'ORDER_CHANGED'
      );
    }

    if (status === 'Cancelled') {
      // Credits and flips paid → refunded, keyed on the order; a crash between
      // the write above and this is completed by sweeper.sweepPendingRefunds.
      await sourcing.refundToWallet(changed);
      await Promise.all(
        changed.items.map((item) =>
          Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }).catch(() => {})
        )
      );
    }


    /**
     * The customer has the goods, so the shop has earned its money.
     *
     * The market equivalent lives in services/dispatch.js, on the rider's
     * completion. This branch had no equivalent at all, so an independent shop
     * was paid for nothing it sold through the app — the customer's wallet was
     * debited and no obligation was ever written.
     *
     * Same shape as the dispatch call deliberately: awaited because it is
     * money, but never allowed to fail a delivery that genuinely happened. The
     * sweeper's backfill picks up anything left with `settledAt` unset.
     */
    if (status === 'Delivered' && order.shop) {
      try {
        await settlement.recordDelivery(order._id);
      } catch (err) {
        console.warn(`[orders] settlement for ${order.orderNumber} deferred: ${err.message}`);
      }
    }

    /**
     * The shopkeeper just confirmed a real order, so it is worth a rider's
     * time to go get it. Without this it sat in the open pool, visible to
     * every on-duty agent at once, with nothing telling any of them it was
     * worth checking until one happened to look — see dispatch.js for why
     * the nearest one is handed the job directly rather than asked.
     *
     * Same shape as the settlement call above: awaited because the whole
     * point is that this happens now, but never allowed to fail the
     * confirmation itself. The sweeper's retry picks up anything this missed.
     */
    if (status === 'Preparing' && order.shop) {
      try {
        await dispatch.offerShopOrderToNearestRider(order._id);
      } catch (err) {
        console.warn(`[orders] shop dispatch for ${order.orderNumber} deferred: ${err.message}`);
      }
    }

    // Re-read so the response carries the refund's paymentStatus as well.
    const updated = (await Order.findById(changed._id)) || changed;
    return res.json({ data: redactForViewer(updated.toJSON(), req.user) });
  }
);

/**
 * Turn a failed redeem into the response the rider's app shows.
 *
 * A wrong code is reported plainly, with the tries left, rather than as a
 * generic failure: the rider is mistyping a number a real person just read out
 * to them. The attempt cap in services/handover.js is what bounds guessing.
 */
function throwHandoverRefusal(result, { holder, notFound, notReady }) {
  if (result.reason === 'NOT_FOUND') throw new ApiError(404, notFound, 'NOT_FOUND');
  if (['WRONG_CODE', 'CODE_LOCKED', 'CODE_NOT_ISSUED', 'ALREADY_VERIFIED'].includes(result.reason)) {
    const { status, message } = handover.refusal(result.reason, { holder, attemptsRemaining: result.attemptsRemaining });
    throw new ApiError(status, message, result.reason, {
      ...(result.attemptsRemaining !== undefined ? { attemptsRemaining: result.attemptsRemaining } : {}),
    });
  }
  throw new ApiError(409, notReady, result.reason || 'NOT_READY');
}

/**
 * The rider types in the code the shop is showing, at the counter.
 *
 * The only path from `Preparing` to `Out for Delivery` for a shop order - see
 * the guard in PATCH /:id/status above. Rider-only: the code proves the SHOP
 * released the goods, so the shop cannot be the one to submit it.
 */
router.post(
  '/:id/verify-pickup',
  requireAuth,
  requireRole('delivery'),
  pickupVerifyLimiter,
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z.object({ code: fields.otpCode }).strict(),
  }),
  async (req, res) => {
    const result = await dispatch.verifyShopPickup({
      orderId: req.valid.params.id,
      riderId: req.user._id,
      code: req.valid.body.code,
    });

    if (!result.verified) {
      throwHandoverRefusal(result, {
        holder: 'shop',
        notFound: 'Order not found.',
        notReady: 'This order is not ready to collect.',
      });
    }

    return res.json({ data: redactForViewer(result.order.toJSON(), req.user) });
  }
);

/**
 * The rider types in the code the customer is showing, at the door.
 *
 * For an order with no market - an independent shop's or a legacy one. A market
 * order is closed through POST /api/rider/orders/:id/deliver instead, with the
 * same code. Replaces the rider's old `PATCH /:id/status -> Delivered`.
 */
router.post(
  '/:id/verify-delivery',
  requireAuth,
  requireRole('delivery'),
  deliveryVerifyLimiter,
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z.object({ code: fields.otpCode }).strict(),
  }),
  async (req, res) => {
    const result = await dispatch.deliverMarketlessOrder({
      orderId: req.valid.params.id,
      riderId: req.user._id,
      code: req.valid.body.code,
    });

    if (!result.delivered) {
      throwHandoverRefusal(result, {
        holder: 'customer',
        notFound: 'Order not found.',
        notReady: 'This order is not out for delivery.',
      });
    }

    return res.json({ data: redactForViewer(result.order.toJSON(), req.user) });
  }
);

/**
 * The code a shop reads out to the rider collecting one of its orders.
 *
 * Shown from the moment the shop accepts (`Preparing`) until the rider has
 * collected. Scoped to `shop: req.user._id` - the order's own shop and nobody
 * else, not even `developer`, because a route that can return one live code to
 * an operator is a route that can return all of them. Created on first read;
 * see services/handover.js.
 */
router.get(
  '/:id/pickup-code',
  requireAuth,
  requireRole('shopkeeper'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const shown = await shopPickupCode(req, (args) => handover.showToHolder(args));
    return res.json({ data: shown });
  }
);

router.post(
  '/:id/pickup-code/reissue',
  requireAuth,
  requireRole('shopkeeper'),
  handoverReissueLimiter,
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const shown = await shopPickupCode(
      req,
      async (args) => (await handover.reissue(args)) || handover.showToHolder(args)
    );
    return res.json({ data: shown });
  }
);

async function shopPickupCode(req, read) {
  const order = await Order.findOne({ _id: req.valid.params.id, shop: req.user._id }).select('status').lean();
  if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  if (order.status !== 'Preparing') {
    throw new ApiError(
      409,
      'A pickup code is shown once you accept an order, until the rider collects it.',
      'CODE_NOT_AVAILABLE'
    );
  }
  const shown = await read({ orderId: order._id, stage: 'pickup', holderId: req.user._id });
  if (!shown) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  return shown;
}

/**
 * The code a customer reads out to the rider at their door.
 *
 * Only once the order is on its way. Showing it earlier would let a rider ask
 * for it over the phone before collecting anything - and a customer who has
 * shared it early has nothing left to confirm the delivery with. Scoped to the
 * order's own customer, for the same reason the pickup code is scoped to the
 * shop.
 */
router.get(
  '/:id/delivery-code',
  requireAuth,
  requireRole('customer'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const shown = await customerDeliveryCode(req, (args) => handover.showToHolder(args));
    return res.json({ data: shown });
  }
);

router.post(
  '/:id/delivery-code/reissue',
  requireAuth,
  requireRole('customer'),
  handoverReissueLimiter,
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const shown = await customerDeliveryCode(
      req,
      async (args) => (await handover.reissue(args)) || handover.showToHolder(args)
    );
    return res.json({ data: shown });
  }
);

async function customerDeliveryCode(req, read) {
  const order = await Order.findOne({ _id: req.valid.params.id, customer: req.user._id }).select('status').lean();
  if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  if (order.status !== 'Out for Delivery') {
    throw new ApiError(
      409,
      'Your delivery code appears here once your order is on its way.',
      'CODE_NOT_AVAILABLE'
    );
  }
  const shown = await read({ orderId: order._id, stage: 'delivery', holderId: req.user._id });
  if (!shown) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  return shown;
}

/**
 * Where the assigned rider is right now, for the shop (or market office) that
 * is waiting on them — while the order is still on `visibilityFilter`'s list
 * for this caller, same as every other read here.
 *
 * Rider-only, not customer-facing: a shop packing an order has a legitimate
 * reason to know whether the pickup is two minutes away, the same reason
 * `redactForViewer` draws the opposite line for the customer's own address —
 * an operational agent's position is not the private fact a stranger's home is.
 *
 * `null` covers three unremarkable states alike — no rider assigned yet, one
 * assigned but no GPS fix yet, or a fix old enough that dispatch itself would
 * treat the rider as gone (`riderStaleLocationSeconds`, the same cutoff
 * services/dispatch.js uses to decide who is even offered a job) — so a
 * shopkeeper never reads a stale pin as a live one.
 */
router.get(
  '/:id/rider-location',
  requireAuth,
  requireRole('shopkeeper', 'market_owner', 'developer'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const order = await Order.findOne({ _id: req.valid.params.id, ...(await visibilityFilter(req.user)) })
      .select('assignedTo')
      .lean();
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
    if (!order.assignedTo) return res.json({ data: null });

    const rider = await User.findById(order.assignedTo)
      .select('rider.lastLocation rider.lastLocationAt')
      .lean();
    const point = rider?.rider?.lastLocation;
    const seenAt = rider?.rider?.lastLocationAt;
    const stale = !seenAt || seenAt.getTime() < Date.now() - config.marketplace.riderStaleLocationSeconds * 1000;
    if (!point?.coordinates || stale) return res.json({ data: null });

    return res.json({
      data: { lat: point.coordinates[1], lng: point.coordinates[0], updatedAt: seenAt },
    });
  }
);

/**
 * Live tracking for the customer: where their rider is and roughly when they
 * arrive.
 *
 * Only while the order is `Out for Delivery`. Before that the rider may be
 * finishing someone else's job or walking a market, and their position tells
 * this customer nothing about this order — it would just be a stranger's
 * location. Once the order leaves, the rider is coming to this customer, the
 * same legitimate reason the shop has for watching the pickup.
 *
 * The estimate is deliberately plain arithmetic: straight-line distance times
 * a road factor at a city scooter speed, plus a minute to park and hand over.
 * It is labelled "about" on screen and floored at two minutes so it never
 * promises a doorbell it cannot ring. A stale or missing fix returns no rider
 * and no estimate, never a guess off an old pin.
 */
const ETA_ROAD_FACTOR = 1.35;
const ETA_SPEED_KMH = 18;

function metresBetween(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

router.get(
  '/:id/tracking',
  requireAuth,
  requireRole('customer'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    const order = await Order.findOne({ _id: req.valid.params.id, customer: req.user._id })
      .select('status assignedTo deliveryLocation')
      .lean();
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');

    const dest = order.deliveryLocation?.coordinates
      ? { lat: order.deliveryLocation.coordinates[1], lng: order.deliveryLocation.coordinates[0] }
      : null;
    const base = { status: order.status, destination: dest, rider: null, distanceMeters: null, etaMinutes: null };
    if (order.status !== 'Out for Delivery' || !order.assignedTo) return res.json({ data: base });

    const rider = await User.findById(order.assignedTo).select('rider.lastLocation rider.lastLocationAt').lean();
    const point = rider?.rider?.lastLocation;
    const seenAt = rider?.rider?.lastLocationAt;
    const stale = !seenAt || seenAt.getTime() < Date.now() - config.marketplace.riderStaleLocationSeconds * 1000;
    if (!point?.coordinates || stale) return res.json({ data: base });

    const at = { lat: point.coordinates[1], lng: point.coordinates[0] };
    let distanceMeters = null;
    let etaMinutes = null;
    if (dest) {
      distanceMeters = Math.round(metresBetween(at, dest));
      const minutes = ((distanceMeters * ETA_ROAD_FACTOR) / 1000 / ETA_SPEED_KMH) * 60 + 1;
      etaMinutes = Math.max(2, Math.round(minutes));
    }
    return res.json({ data: { ...base, rider: { ...at, updatedAt: seenAt }, distanceMeters, etaMinutes } });
  }
);

/**
 * Tip the rider who delivered this order, from the customer's wallet.
 *
 * Own order, delivered, with a rider, once. The whole tip goes to the rider.
 * Debit, credit and the order stamp run in one transaction, and both ledger
 * entries carry per-order idempotency keys, so a double tap or a retried
 * request moves the money once even if it races past the "already tipped"
 * read. An empty wallet is a 402 from the ledger, and nothing is stamped.
 */
const TIP_MAX_RUPEES = 200;

router.post(
  '/:id/tip',
  requireAuth,
  requireRole('customer'),
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z.object({ amount: z.number().int().min(5).max(TIP_MAX_RUPEES) }).strict(),
  }),
  async (req, res) => {
    const { id } = req.valid.params;
    const amountPaise = req.valid.body.amount * 100;

    const order = await Order.findOne({ _id: id, customer: req.user._id }).select('status assignedTo tip').lean();
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
    if (order.status !== 'Delivered') throw new ApiError(409, 'You can tip once the order is delivered.', 'NOT_DELIVERED');
    if (!order.assignedTo) throw new ApiError(409, 'No rider delivered this order.', 'NO_RIDER');
    if (order.tip?.amountPaise) throw new ApiError(409, 'You already tipped for this order.', 'ALREADY_TIPPED');

    const tipped = await withTransaction(async (session) => {
      const stamped = await Order.findOneAndUpdate(
        { _id: id, customer: req.user._id, 'tip.amountPaise': { $exists: false } },
        { $set: { tip: { amountPaise, at: new Date() } } },
        { returnDocument: 'after', session }
      );
      if (!stamped) return null;
      await wallet.debit({
        userId: req.user._id,
        amountPaise,
        reason: 'rider_tip',
        idempotencyKey: `tip:${id}:from`,
        order: order._id,
        note: 'Tip for your rider',
        session,
      });
      await wallet.credit({
        userId: order.assignedTo,
        amountPaise,
        reason: 'rider_tip',
        idempotencyKey: `tip:${id}:to`,
        order: order._id,
        note: 'Tip from a customer',
        session,
      });
      return stamped;
    });

    if (!tipped) throw new ApiError(409, 'You already tipped for this order.', 'ALREADY_TIPPED');
    return res.json({ data: { tip: { amount: amountPaise / 100, at: tipped.tip.at } } });
  }
);

router.post(
  '/:id/claim',
  requireAuth,
  requireRole('delivery'),
  validate({ params: z.object({ id: fields.objectId }).strict() }),
  async (req, res) => {
    /**
     * Conditional update: only an unassigned order can be claimed, so two agents
     * racing for the same order cannot both win.
     *
     * Scoped to `market: null` — legacy and independent-shop orders. A market
     * order is offered to one rider at a time, nearest first, and letting anyone
     * grab it here would undercut that cascade and hand the job to a rider who
     * happened to be watching the list rather than the one standing closest to
     * the market. Riders take those through POST /api/rider/orders/:id/accept.
     *
     * An independent shop belongs on this side on purpose: it has no market, so
     * there is no origin for the cascade to measure from.
     */

    /**
     * Approval gate, mirroring POST /rider/orders/:id/accept — this claim is
     * the shop/legacy twin of that route, and it is the one that actually has
     * to be closed: without it, a stranger who proved one phone number could
     * become `assignedTo` on a real order, and the next GET /orders would hand
     * them the customer's name, phone, exact address and, on a COD order, the
     * cash to collect.
     */
    if (!(await mayTakeWork(req.user))) {
      throw new ApiError(
        403,
        'Your delivery account has not been approved yet, so you cannot take orders.',
        'RIDER_NOT_APPROVED'
      );
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: req.valid.params.id,
        assignedTo: null,
        market: null,
        status: { $in: ['Preparing', 'Out for Delivery'] },
      },
      { $set: { assignedTo: req.user._id } },
      { returnDocument: 'after' }
    );
    if (!order) throw new ApiError(409, 'That order is no longer available to claim.', 'ALREADY_CLAIMED');
    return res.json({ data: order.toJSON() });
  }
);

/**
 * Proof-of-delivery photo — assigned rider only.
 *
 * Allowed while the order is out for delivery (shop/legacy) or has left the
 * market (fulfillment dispatched). Customers never upload; they may see
 * `deliveryProof.url` on the order payload once set.
 */
router.put(
  '/:id/delivery-proof',
  requireAuth,
  requireRole('delivery'),
  photoBody,
  validate({
    params: z.object({ id: fields.objectId }).strict(),
    body: z.object({ image: z.string().min(32).max(2_000_000) }).strict(),
  }),
  async (req, res) => {
    const order = await Order.findOne({
      _id: req.valid.params.id,
      assignedTo: req.user._id,
    });
    if (!order) throw new ApiError(404, 'Order not found.', 'NOT_FOUND');

    const outForDelivery =
      order.status === 'Out for Delivery' ||
      order.fulfillment?.status === 'dispatched' ||
      order.fulfillment?.status === 'collecting';
    if (!outForDelivery) {
      throw new ApiError(
        409,
        'Take a delivery photo only once the order is on the way to the customer.',
        'NOT_OUT_FOR_DELIVERY'
      );
    }

    const parsed = requirePhotoDataUri(req.valid.body.image);
    const previousPublicId = order.deliveryProof?.publicId || null;

    const uploaded = await media.uploadImage({
      folder: `vegdrop/delivery/${order._id.toHexString()}`,
      dataUri: parsed.dataUri,
      publicId: 'proof',
    });

    order.deliveryProof = {
      url: uploaded.url,
      publicId: uploaded.publicId,
      takenAt: new Date(),
    };
    await order.save();

    if (previousPublicId && previousPublicId !== uploaded.publicId) {
      await media.destroyImage(previousPublicId);
    }

    return res.json({
      data: {
        url: order.deliveryProof.url,
        takenAt: order.deliveryProof.takenAt,
      },
    });
  }
);

module.exports = router;

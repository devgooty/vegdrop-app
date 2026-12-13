'use strict';

const express = require('express');
const StockAlert = require('../models/StockAlert');
const Product = require('../models/Product');
const { ApiError } = require('../middleware/errors');
const { validate, z, fields } = require('../middleware/validate');
const { requireAuth, requireRole } = require('../middleware/auth');

/**
 * Back-in-stock alerts. See models/StockAlert.js for why alerts are claimed
 * by the app rather than fired by stock writes.
 */
const router = express.Router();
const gate = [requireAuth, requireRole('customer')];

/** Enough for a real shopping list, small enough that a script cannot grow it without bound. */
const MAX_ALERTS = 50;

router.get('/', ...gate, async (req, res) => {
  const rows = await StockAlert.find({ user: req.user._id }).select('product').lean();
  res.json({ data: { productIds: rows.map((r) => String(r.product)) } });
});

router.post(
  '/',
  ...gate,
  validate({ body: z.object({ productId: fields.objectId }).strict() }),
  async (req, res) => {
    const { productId } = req.valid.body;
    const product = await Product.findOne({ _id: productId, isActive: true }).select('_id').lean();
    if (!product) throw new ApiError(404, 'Product not found.', 'NOT_FOUND');
    if ((await StockAlert.countDocuments({ user: req.user._id })) >= MAX_ALERTS) {
      throw new ApiError(409, `You can follow up to ${MAX_ALERTS} items.`, 'TOO_MANY_ALERTS');
    }
    await StockAlert.updateOne(
      { user: req.user._id, product: productId },
      { $setOnInsert: { user: req.user._id, product: productId } },
      { upsert: true }
    );
    res.status(201).json({ data: { productId } });
  }
);

router.delete(
  '/:productId',
  ...gate,
  validate({ params: z.object({ productId: fields.objectId }).strict() }),
  async (req, res) => {
    await StockAlert.deleteOne({ user: req.user._id, product: req.valid.params.productId });
    res.status(204).end();
  }
);

/**
 * Hand back every followed product that is in stock now, and forget those
 * alerts. A POST because it consumes them: a GET that deleted rows would be
 * replayed by any prefetch or retry.
 */
router.post('/claim', ...gate, async (req, res) => {
  const rows = await StockAlert.find({ user: req.user._id }).select('product').lean();
  if (rows.length === 0) return res.json({ data: { products: [] } });

  const ready = await Product.find({ _id: { $in: rows.map((r) => r.product) }, isActive: true, stock: { $gt: 0 } })
    .select('name nameTe nameHi')
    .lean();
  if (ready.length > 0) {
    await StockAlert.deleteMany({ user: req.user._id, product: { $in: ready.map((p) => p._id) } });
  }
  res.json({
    data: { products: ready.map((p) => ({ id: String(p._id), name: p.name, nameTe: p.nameTe, nameHi: p.nameHi })) },
  });
});

module.exports = router;

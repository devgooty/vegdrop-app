'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate, z } = require('../middleware/validate');
const { couponQuoteLimiter } = require('../middleware/rateLimit');
const coupons = require('../services/coupons');

const router = express.Router();

/**
 * Preview a coupon against the basket the customer is looking at.
 *
 * `basketPaise` comes from the client, which is acceptable ONLY because this
 * is a preview: it decides what the basket screen shows, never what is
 * charged. Checkout prices the basket itself and runs the same `quote` again,
 * so a client that lies here is shown a discount it then does not get.
 */
router.post(
  '/quote',
  requireAuth,
  requireRole('customer', 'developer'),
  couponQuoteLimiter,
  validate({
    body: z
      .object({
        code: z.string().trim().min(1).max(24),
        basketPaise: z.number().int().min(0).max(100_000_000),
      })
      .strict(),
  }),
  async (req, res) => {
    const { coupon, discountPaise } = await coupons.quote({
      code: req.valid.body.code,
      user: req.user,
      basketPaise: req.valid.body.basketPaise,
    });
    res.json({
      data: {
        code: coupon.code,
        description: coupon.description,
        discount: discountPaise / 100,
        discountPaise,
      },
    });
  }
);

module.exports = router;

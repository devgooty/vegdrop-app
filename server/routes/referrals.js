'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate, z } = require('../middleware/validate');
const { couponQuoteLimiter } = require('../middleware/rateLimit');
const referrals = require('../services/referrals');

const router = express.Router();

router.use(requireAuth, requireRole('customer', 'developer'));

/** The invite card: this account's code, how many friends joined, and whether it may still enter one. */
router.get('/me', async (req, res) => {
  if (!referrals.enabled()) return res.json({ data: { enabled: false } });
  res.json({ data: await referrals.summary(req.user) });
});

/**
 * Enter a friend's code. Shares the coupon limiter: both take a short code
 * that is worth money, and both must not be guessable by brute force.
 */
router.post(
  '/claim',
  couponQuoteLimiter,
  validate({ body: z.object({ code: z.string().trim().min(4).max(16) }).strict() }),
  async (req, res) => {
    res.json({ data: await referrals.claim(req.user, req.valid.body.code) });
  }
);

module.exports = router;

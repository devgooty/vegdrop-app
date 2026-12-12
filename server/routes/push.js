'use strict';

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { validate, z } = require('../middleware/validate');
const PushToken = require('../models/PushToken');

const router = express.Router();

const tokenBody = z.object({
  token: z.string().min(20).max(4096),
  platform: z.enum(['android', 'web']).default('android'),
  app: z.enum(['customer', 'shopkeeper', 'delivery']),
}).strict();

/**
 * Register this device for the signed-in account. An upsert on the token, so
 * the same phone signing into a different account moves to it rather than
 * keeping the previous account's alerts.
 */
router.post('/register', requireAuth, validate({ body: tokenBody }), async (req, res) => {
  const { token, platform, app } = req.valid.body;
  await PushToken.updateOne(
    { token },
    { $set: { user: req.user._id, platform, app, lastSeenAt: new Date() } },
    { upsert: true }
  );
  res.status(204).end();
});

/** Sign-out: stop alerts to this device. Scoped to the caller's own token. */
router.post(
  '/unregister',
  requireAuth,
  validate({ body: z.object({ token: z.string().min(20).max(4096) }).strict() }),
  async (req, res) => {
    await PushToken.deleteOne({ token: req.valid.body.token, user: req.user._id });
    res.status(204).end();
  }
);

module.exports = router;

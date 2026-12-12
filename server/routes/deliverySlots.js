'use strict';

const express = require('express');
const deliverySlots = require('../services/deliverySlots');

const router = express.Router();

/**
 * The delivery windows a basket can book right now. Public: a guest looking
 * at the basket sees the same choice they will get after signing in, and
 * nothing here is about anyone in particular.
 */
router.get('/', (_req, res) => {
  res.json({
    data: {
      enabled: deliverySlots.enabled(),
      slots: deliverySlots.available().map((s) => ({
        start: s.start.toISOString(),
        end: s.end.toISOString(),
        label: s.label,
        dayOffset: s.dayOffset,
      })),
    },
  });
});

module.exports = router;

'use strict';

const config = require('../config/env');
const { startOfMarketDay } = require('../utils/marketDay');
const { ApiError } = require('../middleware/errors');

/**
 * Delivery windows a customer can book, and when a booked order becomes due
 * for a rider.
 *
 * A window is an absolute [start, end) pair of Dates, computed from the
 * configured market-local windows (config.deliverySlots) on market days — the
 * same IST day boundary every other date in this codebase uses, so "today's
 * 7–9am" is never the UTC host's yesterday.
 *
 * A booked order is sourced and packed straight away like any other; only the
 * RIDER waits. Packing early costs nothing, and a stall that cannot fill the
 * order should say so hours before the window, not minutes.
 */

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function enabled() {
  return config.deliverySlots.windows.length > 0;
}

/** Bookable windows from now, soonest first. */
function available(now = new Date()) {
  if (!enabled()) return [];
  const { windows, bookingLeadMinutes, daysAhead } = config.deliverySlots;
  const earliest = now.getTime() + bookingLeadMinutes * MINUTE;
  const today = startOfMarketDay(now).getTime();
  const out = [];
  for (let d = 0; d < Math.max(1, daysAhead); d += 1) {
    const dayStart = today + d * DAY;
    for (const w of windows) {
      const start = dayStart + w.start * MINUTE;
      if (start < earliest) continue;
      out.push({ start: new Date(start), end: new Date(dayStart + w.end * MINUTE), label: w.label, dayOffset: d });
    }
  }
  return out;
}

/**
 * The window a checkout asked for, or a 400. Matched on the exact start time
 * against `available()`, so a client cannot book a window that is not on
 * offer — one already too close to pack, or one at 3am.
 */
function resolve(startIso, now = new Date()) {
  const asked = new Date(startIso).getTime();
  const slot = Number.isNaN(asked) ? null : available(now).find((s) => s.start.getTime() === asked);
  if (!slot) {
    throw new ApiError(400, 'That delivery time is no longer available. Pick another.', 'SLOT_UNAVAILABLE');
  }
  return { start: slot.start, end: slot.end };
}

/** The latest window start that is due for a rider right now. */
function dueBefore(now = new Date()) {
  return new Date(now.getTime() + config.deliverySlots.dispatchLeadMinutes * MINUTE);
}

/** True while a slotted order should not yet be offered to a rider. */
function notYetDue(order, now = new Date()) {
  const start = order?.deliverySlot?.start;
  return Boolean(start) && new Date(start).getTime() > dueBefore(now).getTime();
}

/**
 * Mongo clause for "no slot, or a slot that is due". The sweeper's retry
 * queries are capped at a batch size, so without this a morning's worth of
 * booked evening orders would fill every batch and starve the orders that
 * do need a rider now.
 */
function dueClause(now = new Date()) {
  return { $or: [{ 'deliverySlot.start': null }, { 'deliverySlot.start': { $lte: dueBefore(now) } }] };
}

module.exports = { enabled, available, resolve, notYetDue, dueClause, dueBefore };

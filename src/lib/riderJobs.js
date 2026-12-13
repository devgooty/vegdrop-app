/**
 * Is this order waiting for THIS rider to tap Accept or Decline?
 *
 * Only an independent-shop order has that step: the shop accepts, dispatch
 * offers it to one rider by setting `assignedTo` with `riderAcceptedAt` still
 * null, and the rider answers. A market order has no such step on the order —
 * the rider takes it from the market offer (`fulfillment.riderOffer`), and that
 * claim sets `assignedTo` without ever setting `riderAcceptedAt`. So "assigned
 * but not accepted" alone is true of every market job a rider has ALREADY
 * taken, for as long as it is Preparing.
 *
 * The bell used that bare test, and told riders "New pickup at a shop — accept
 * or decline" for market jobs they had accepted, with no button anywhere to
 * answer it. The job card already required a shop; both now ask this one
 * question so they cannot drift apart again.
 */
export function awaitsRiderAccept(order) {
  return Boolean(
    order &&
      order.shopName &&
      order.status === 'Preparing' &&
      order.assignedTo &&
      !order.riderAccepted
  );
}

/**
 * Developer Console & Database Administration Service
 *
 * All endpoints require the `developer` role. Authorised server-side.
 */

import { api } from './apiClient';

/**
 * Fetch top-level KPIs, 7-day and 30-day revenue trends, and recent orders/users.
 */
export async function fetchDeveloperOverview() {
  const result = await api.get('/developer/overview');
  return result.data;
}

/**
 * Fetch live MongoDB database connection status, collection document counts, and memory/uptime diagnostics.
 */
export async function fetchDatabaseStatus() {
  const result = await api.get('/developer/db-status');
  return result.data;
}

/**
 * Fetch daily active registrations and role distribution over a time window (e.g. 7 or 30 days).
 */
export async function fetchUsageAnalytics(days = 7) {
  const result = await api.get(`/developer/usage-analytics?days=${days}`);
  return result.data;
}

/**
 * Fetch live system alerts (pending KYC, pending stall requests, low stock, unassigned orders).
 */
export async function fetchSystemAlerts() {
  const result = await api.get('/developer/alerts');
  return result.data;
}

/**
 * Fetch list of shopkeepers with their stall details, products count, and KYC state.
 */
export async function fetchShopkeeperAnalytics() {
  const result = await api.get('/developer/shopkeepers');
  return result.data;
}

/**
 * Fetch list of delivery partners with on-duty status, deliveries count, and bank status.
 */
export async function fetchDeliveryAnalytics() {
  const result = await api.get('/developer/riders');
  return result.data;
}

/**
 * Approve or reject a self-registered delivery rider.
 *
 * This is the only way an account created through
 * `POST /auth/delivery/register/*` ever becomes dispatchable:
 * `services/dispatch.js` filters offers on `rider.approvalStatus === 'approved'`
 * and `routes/rider.js` gates the rider's own routes on the same field, so a
 * rider sits at 'pending' until someone calls this.
 *
 * Rejecting also takes them off duty and bumps `tokenVersion`, so the decision
 * reaches the delivery app on its next request rather than at token expiry.
 *
 * @param {string} riderId
 * @param {'approved'|'rejected'} decision
 * @param {string} [reason] shown to a rejected rider; ignored on approval
 */
export async function setRiderApproval(riderId, decision, reason = '') {
  const result = await api.post(`/developer/riders/${riderId}/approval`, {
    decision,
    ...(decision === 'rejected' && reason ? { reason } : {}),
  });
  return result.data;
}

/**
 * Fetch wallet transactions and payout ledger summary.
 */
export async function fetchPaymentLedger() {
  const result = await api.get('/developer/payments');
  return result.data;
}

/**
 * Fetch full database collections snapshot for debugging and inspection.
 */
export async function fetchSystemDump() {
  const result = await api.get('/developer/dump');
  return result.data;
}

/** Customer problem reports, newest first. `status` filters: open|resolved|rejected. */
export async function fetchOrderIssues(status = 'open') {
  const result = await api.get(`/developer/issues${status ? `?status=${status}` : ''}`);
  return result.data;
}

/**
 * Settle a problem report. `refund` is rupees, credited to the customer's
 * wallet once (the server refuses a refund above the order total or on a
 * rejection).
 */
export async function resolveOrderIssue(id, { status, note = '', refund = 0 }) {
  const body = { status };
  if (note.trim()) body.note = note.trim();
  if (refund > 0) body.refund = refund;
  const result = await api.post(`/developer/issues/${id}/resolve`, body);
  return result.data;
}

/** Promo codes, newest first. */
export async function fetchCoupons() {
  const result = await api.get('/developer/coupons');
  return result.data.coupons;
}

/** Issue a promo code. `amount` is whole rupees credited per customer. */
export async function createCoupon({ code, amount, maxRedemptions, expiresAt }) {
  const body = { code, amount, maxRedemptions };
  if (expiresAt) body.expiresAt = expiresAt;
  const result = await api.post('/developer/coupons', body);
  return result.data.coupon;
}

export async function setCouponActive(id, active) {
  const result = await api.post(`/developer/coupons/${id}/active`, { active });
  return result.data.coupon;
}

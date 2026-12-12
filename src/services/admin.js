/**
 * Admin Console API helpers.
 *
 * These endpoints are role-gated server-side for `admin` and `developer`.
 */

import { api } from './apiClient';

export async function fetchSharePolicy() {
  const result = await api.get('/admin/share-policy');
  return result.policy;
}

export async function saveSharePolicy(body) {
  const result = await api.put('/admin/share-policy', body);
  return result.policy;
}

export async function fetchAdminMarkets() {
  const result = await api.get('/admin/markets');
  return result.data;
}

export async function fetchMarketSharePolicy(id) {
  return api.get(`/admin/markets/${id}/share-policy`);
}

export async function saveMarketSharePolicy(id, body) {
  return api.put(`/admin/markets/${id}/share-policy`, body);
}

export async function clearMarketSharePolicy(id) {
  return api.delete(`/admin/markets/${id}/share-policy`);
}

// --- Coupons ------------------------------------------------------------------
// Rupees on the wire, like every money field the client sends. `value` is a
// whole percent for a percent coupon and rupees for a flat one.

export async function fetchCoupons() {
  const result = await api.get('/admin/coupons');
  return result.data;
}

export async function createCoupon(body) {
  const result = await api.post('/admin/coupons', body);
  return result.data;
}

export async function updateCoupon(id, body) {
  const result = await api.patch(`/admin/coupons/${id}`, body);
  return result.data;
}

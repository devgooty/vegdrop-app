import { useSyncExternalStore } from 'react';
import { api } from './apiClient';

/**
 * Back-in-stock alerts, held in one module-level set so every "Notify me"
 * button on the screen agrees without prop-drilling. App.jsx calls
 * `startStockAlerts()` when a customer session exists and `stopStockAlerts()`
 * when it ends; a guest has no set and is asked to sign in.
 *
 * Nothing here lives in web storage — the list is the server's, fetched per
 * session (see "Don't reintroduce cross-app state sharing" in CLAUDE.md).
 */
let followed = null; // null = no customer session
const listeners = new Set();

function emit() {
  for (const fn of listeners) fn();
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The followed product ids, or null when nobody is signed in as a customer. */
export function useFollowedProducts() {
  return useSyncExternalStore(subscribe, () => followed);
}

/**
 * Claim what came back in stock, then load what is still followed.
 * @returns {Promise<Array<{id: string, name: string, nameTe?: string, nameHi?: string}>>}
 */
export async function startStockAlerts() {
  const claimed = await api.post('/stock-alerts/claim', {});
  const list = await api.get('/stock-alerts');
  followed = new Set(list.data.productIds);
  emit();
  return claimed.data.products;
}

export function stopStockAlerts() {
  followed = null;
  emit();
}

export async function followProduct(productId) {
  await api.post('/stock-alerts', { productId });
  followed = new Set(followed || []);
  followed.add(String(productId));
  emit();
}

export async function unfollowProduct(productId) {
  await api.delete(`/stock-alerts/${productId}`);
  followed = new Set(followed || []);
  followed.delete(String(productId));
  emit();
}

import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Navigation } from 'lucide-react';
import { fetchRiderLocation } from '../services/orders';
import { useLanguage } from '../i18n/LanguageContext';

// Leaflet only loads once a customer actually opens tracking on an order that
// is on its way — never on first paint (see "Performance" in CLAUDE.md).
const DeliveryRouteMap = lazy(() => import('./DeliveryRouteMap'));

const POLL_MS = 10_000;

/**
 * Where the rider carrying this customer's order is, refreshed every ten
 * seconds while the tracking sheet is open and the tab is visible.
 *
 * The server answers only while the order is Out for Delivery, and only for
 * the customer's own order, so this component asks nothing it may not know.
 * A failed poll or a stale fix shows a plain "not available yet" line rather
 * than an old pin — a frozen dot that looks live is worse than none.
 */
export default function RiderLiveTrack({ order }) {
  const { t } = useLanguage();
  const [rider, setRider] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const orderId = order.serverId;

  useEffect(() => {
    let alive = true;
    let timer = null;

    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const fix = await fetchRiderLocation(orderId);
          if (alive) setRider(fix && typeof fix.lat === 'number' ? fix : null);
        } catch {
          if (alive) setRider(null);
        }
        if (alive) setLoaded(true);
      }
      if (alive) timer = setTimeout(tick, POLL_MS);
    };
    tick();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [orderId]);

  const customer =
    order.deliveryLat != null && order.deliveryLng != null
      ? { lat: order.deliveryLat, lng: order.deliveryLng }
      : null;

  if (!loaded) return null;

  if (!rider) {
    return (
      <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-[13px] text-gray-500">
        <Navigation className="w-4 h-4 shrink-0" />
        {t('orders.riderLocationPending')}
      </div>
    );
  }

  return (
    <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-gray-100">
      <Suspense fallback={<div className="h-[200px] bg-gray-50" />}>
        <DeliveryRouteMap rider={rider} customer={customer} status="dispatched" height={200} />
      </Suspense>
      <p className="px-3 py-2 text-[12px] text-gray-500">
        {t('orders.riderLocationUpdated', {
          time: new Date(rider.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        })}
      </p>
    </div>
  );
}

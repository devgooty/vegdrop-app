import { lazy, Suspense, useEffect, useState } from 'react';
import { Bike } from 'lucide-react';
import { fetchOrderTracking } from '../services/orders';
import { useLanguage } from '../i18n/LanguageContext';

// Leaflet stays out of the first-load bundle — see "A named manualChunks
// entry is EAGER" in CLAUDE.md. Lazy at every import site.
const DeliveryRouteMap = lazy(() => import('./DeliveryRouteMap'));

const POLL_MS = 15000;

/**
 * Where the rider is and roughly when they arrive, for an order that is out
 * for delivery. Polls every 15 s while the tab is visible, the same pause
 * rule the order list follows. Everything shown comes from the server; with
 * no fresh fix it says so rather than drawing an old pin.
 */
export default function LiveRiderTracker({ orderId }) {
  const { t } = useLanguage();
  const [data, setData] = useState(undefined);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const next = await fetchOrderTracking(orderId);
          if (!cancelled) setData(next);
        } catch {
          if (!cancelled) setData((d) => d ?? null);
        }
      }
      if (!cancelled) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  if (data === undefined) {
    return <div className="mx-5 mb-3 h-40 rounded-2xl bg-gray-100 animate-pulse" />;
  }

  if (!data?.rider) {
    return (
      <p className="mx-5 mb-3 text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-center">
        {t('tracking.waitingGps')}
      </p>
    );
  }

  const km = data.distanceMeters != null ? (data.distanceMeters / 1000).toFixed(1) : null;

  return (
    <div className="mx-5 mb-3">
      {data.etaMinutes != null && (
        <div className="flex items-center gap-2 mb-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          <Bike className="w-5 h-5 text-emerald-700" />
          <p className="text-[13.5px] font-black text-emerald-900">
            {t('tracking.eta', { minutes: data.etaMinutes })}
            {km && <span className="font-semibold text-emerald-700"> · {t('tracking.away', { km })}</span>}
          </p>
        </div>
      )}
      <div className="rounded-2xl overflow-hidden border border-gray-200">
        <Suspense fallback={<div style={{ height: 180 }} className="bg-gray-100 animate-pulse" />}>
          <DeliveryRouteMap
            rider={data.rider}
            market={null}
            customer={data.destination}
            status="dispatched"
            height={180}
          />
        </Suspense>
      </div>
      <p className="text-[11px] text-gray-500 mt-1.5">{t('tracking.estimateNote')}</p>
    </div>
  );
}

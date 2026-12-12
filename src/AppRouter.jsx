import React, { useState, useEffect, Suspense, lazy } from 'react';
import SplashScreen from './components/SplashScreen';
import { installTapHaptics } from './lib/haptics';
import { pinnedShell } from './lib/appShell';

/**
 * Hash-based routing between the role apps.
 *
 * Each app is code-split. A customer opening the storefront should not download
 * the shopkeeper inventory tooling or the delivery map stack — those are large
 * (Leaflet alone is substantial) and irrelevant to them. Splitting here is the
 * single highest-leverage cut because the role apps share almost no leaf
 * components.
 */
const App = lazy(() => import('./App'));
const ShopkeeperApp = lazy(() => import('./ShopkeeperApp'));
const DeliveryApp = lazy(() => import('./DeliveryApp'));
const DeveloperApp = lazy(() => import('./DeveloperApp'));
const MarketOwnerApp = lazy(() => import('./MarketOwnerApp'));
const AdminApp = lazy(() => import('./AdminApp'));

function getRoute() {
  // Inside the shopkeeper or delivery APK, that app and nothing else.
  const shell = pinnedShell();
  if (shell) return shell;
  const hash = window.location.hash.replace('#', '') || '/';
  if (hash.startsWith('/shopkeeper')) return 'shopkeeper';
  if (hash.startsWith('/delivery')) return 'delivery';
  if (hash.startsWith('/developer')) return 'developer';
  if (hash.startsWith('/admin')) return 'admin';
  if (hash.startsWith('/market-owner')) return 'market_owner';
  return 'customer';
}

export default function AppRouter() {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Mounted once, above the role switch, so a tap vibrates the same way
  // whichever app is active.
  useEffect(() => installTapHaptics(), []);

  const Active =
    route === 'shopkeeper'
      ? ShopkeeperApp
      : route === 'delivery'
      ? DeliveryApp
      : route === 'developer'
      ? DeveloperApp
      : route === 'admin'
      ? AdminApp
      : route === 'market_owner'
      ? MarketOwnerApp
      : App;

  return (
    // The splash doubles as the chunk-loading state, so switching routes never
    // shows a blank frame. No `onComplete` here on purpose: there is nothing to
    // hand over to until the chunk resolves, so the splash assembles and then
    // holds. With a no-op it faded itself to transparent after ~2.5s and left a
    // blank screen behind on any connection slower than that.
    //
    // `edition` is passed even though the app inside the chunk will render its
    // own splash with the same value: the route is known here and the chunk is
    // not, so without it a shopkeeper's launch began under the customer brand
    // line and changed word once the download landed.
    <Suspense fallback={<SplashScreen edition={route === 'customer' ? undefined : route} />}>
      <Active />
    </Suspense>
  );
}

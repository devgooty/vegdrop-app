import { useEffect } from 'react';
import { enablePushAlerts } from '../services/nativePush';

/**
 * Register this device for order alerts once someone is signed in. A no-op in
 * a browser and on an APK built without Firebase (see services/nativePush.js);
 * re-runs when a different account signs in on the same phone.
 */
export default function usePushAlerts(user, app, allowedRoles) {
  const userId = user?.id;
  const allowed = Boolean(user && (!allowedRoles || allowedRoles.includes(user.role)));
  useEffect(() => {
    if (!userId || !allowed) return;
    enablePushAlerts(app);
  }, [userId, allowed, app]);
}

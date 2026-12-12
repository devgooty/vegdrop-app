/**
 * Order alerts on the Android apps, through the Capacitor push plugin.
 *
 * Reached through the bridge Capacitor injects into the live page (the app
 * loads the website, see CLAUDE.md "Android app"), like nativeLocation.js and
 * nativeSpeech.js — no npm import, so a browser build carries nothing extra
 * and a page served to an APK without the plugin simply finds nothing.
 *
 * The order of checks is the safety property:
 *   1. the push plugin and our VegDropPush status plugin both exist;
 *   2. VegDropPush says this APK was built with a Firebase config —
 *      PushNotifications.register() on a build without one crashes the app;
 *   3. the user grants the notification permission (Android 13+ asks).
 * Only then is the device registered and its token sent to the server.
 */
import { api } from './apiClient';

const PUSH = 'PushNotifications';
const STATUS = 'VegDropPush';

let registeredToken = null;
let listening = false;

function bridge() {
  return typeof window === 'undefined' ? null : window.Capacitor || null;
}

function hasPlugin(name) {
  const cap = bridge();
  return Boolean(
    cap?.nativePromise &&
      typeof cap.addListener === 'function' &&
      Array.isArray(cap.PluginHeaders) &&
      cap.PluginHeaders.some((plugin) => plugin.name === name)
  );
}

/**
 * Ask for alerts and register this device for the signed-in account.
 * `app` is which of the three apps this is ('customer' | 'shopkeeper' |
 * 'delivery'), so a rider who also shops gets job alerts in the Rider app.
 * Safe to call on every sign-in and in a browser; never throws.
 */
export async function enablePushAlerts(app) {
  try {
    if (!hasPlugin(PUSH) || !hasPlugin(STATUS)) return false;
    const cap = bridge();

    const status = await cap.nativePromise(STATUS, 'status', {});
    if (!status?.available) return false;

    let perm = await cap.nativePromise(PUSH, 'checkPermissions', {});
    if (perm?.receive === 'prompt' || perm?.receive === 'prompt-with-rationale') {
      perm = await cap.nativePromise(PUSH, 'requestPermissions', {});
    }
    if (perm?.receive !== 'granted') return false;

    // Android 8+ shows nothing without a channel; the server sends to 'orders'.
    await cap
      .nativePromise(PUSH, 'createChannel', {
        id: 'orders',
        name: 'Orders',
        description: 'New orders, delivery jobs and order updates',
        importance: 5,
        visibility: 1,
      })
      .catch(() => {});

    if (!listening) {
      listening = true;
      cap.addListener(PUSH, 'registration', ({ value }) => {
        registeredToken = value;
        api.post('/push/register', { token: value, platform: 'android', app }).catch(() => {});
      });
      cap.addListener(PUSH, 'registrationError', () => {});
    }
    await cap.nativePromise(PUSH, 'register', {});
    return true;
  } catch {
    return false;
  }
}

/** On sign-out: stop alerts to this device for the account leaving. */
export async function unregisterPush() {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await api.post('/push/unregister', { token }).catch(() => {});
}

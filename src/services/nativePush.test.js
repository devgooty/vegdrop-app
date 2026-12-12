import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('./apiClient', () => ({ api: { post: vi.fn(() => Promise.resolve({})) } }));

import { api } from './apiClient';
import { enablePushAlerts } from './nativePush';

/**
 * The property that matters: on an APK built without Firebase,
 * PushNotifications.register() is never called, because on Android that call
 * crashes the app rather than failing.
 */
function fakeBridge({ available, permission = 'granted' }) {
  const calls = [];
  const listeners = {};
  globalThis.window = {};
  window.Capacitor = {
    PluginHeaders: [{ name: 'PushNotifications' }, { name: 'VegDropPush' }],
    addListener: (plugin, event, cb) => {
      listeners[`${plugin}.${event}`] = cb;
    },
    nativePromise: vi.fn(async (plugin, method) => {
      calls.push(`${plugin}.${method}`);
      if (plugin === 'VegDropPush') return { available };
      if (method === 'checkPermissions' || method === 'requestPermissions') return { receive: permission };
      if (method === 'register') listeners['PushNotifications.registration']?.({ value: 'tok-123' });
      return {};
    }),
  };
  return calls;
}

describe('enablePushAlerts', () => {
  beforeEach(() => api.post.mockClear());
  afterEach(() => {
    delete globalThis.window;
  });

  it('does nothing in a browser', async () => {
    expect(await enablePushAlerts('customer')).toBe(false);
  });

  it('never registers on a build without a Firebase config', async () => {
    const calls = fakeBridge({ available: false });
    expect(await enablePushAlerts('customer')).toBe(false);
    expect(calls).toEqual(['VegDropPush.status']);
  });

  it('does not register when the user refuses notifications', async () => {
    const calls = fakeBridge({ available: true, permission: 'denied' });
    expect(await enablePushAlerts('delivery')).toBe(false);
    expect(calls).not.toContain('PushNotifications.register');
  });

  it('registers and sends the token with the app it belongs to', async () => {
    const calls = fakeBridge({ available: true });
    expect(await enablePushAlerts('shopkeeper')).toBe(true);
    expect(calls).toContain('PushNotifications.register');
    expect(api.post).toHaveBeenCalledWith('/push/register', { token: 'tok-123', platform: 'android', app: 'shopkeeper' });
  });
});

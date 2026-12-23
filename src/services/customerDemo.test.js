import { describe, expect, test, vi } from 'vitest';
import { createStore } from '../../demo/client';

async function call(store, method, url, data) {
  return (await store.request(method, url, data)).data;
}
const get = (store, url) => call(store, 'GET', url);
const balance = async store => (await get(store, '/wallet')).balancePaise;

describe('standalone customer demo', () => {
  test('orders, profiles and wallet changes disappear in a fresh document', async () => {
    const first = createStore();
    const second = createStore();
    const before = await balance(first);
    const tom = (await get(first, '/markets/demo-market/catalog')).find(p => /Tomato/.test(p.name));
    const order = await call(first, 'POST', '/orders', {
      items: [{ productId: tom.id, quantity: 1 }], paymentMethod: 'wallet', address: 'Sample street',
    });
    expect(order.totalAmountPaise).toBe(6500);
    expect(await balance(first)).toBe(before - 6500);
    await call(first, 'PATCH', '/users/sample-customer', { name: 'Changed', role: 'developer' });
    expect(first.session().role).toBe('customer');
    expect(second.session().name).toBe('Demo Customer');
    expect(await balance(second)).toBe(before);
    expect(await get(second, '/orders')).toHaveLength(3);
    const cancel = () => call(first, 'PATCH', '/orders/' + order.id + '/status', { status: 'Cancelled' });
    const attempts = await Promise.allSettled([cancel(), cancel()]);
    expect(attempts.filter(a => a.status === 'fulfilled')).toHaveLength(1);
    expect(await balance(first)).toBe(before);
  });

  test('sample credits are local, once-only and cannot be redeemed in a different session', async () => {
    const store = createStore();
    const before = await balance(store);
    const intent = await call(store, 'POST', '/wallet/topup/create', { amount: 20 });
    expect(intent.isMock).toBe(true);
    const verify = s => call(s, 'POST', '/wallet/topup/verify', { razorpay_order_id: intent.razorpayOrderId });
    await expect(verify(createStore())).rejects.toThrow();
    await verify(store);
    await expect(verify(store)).rejects.toThrow();
    expect(await balance(store)).toBe(before + 2000);
  });

  test('sample phone verification is local, single-use and cannot create a login', async () => {
    const store = createStore();
    const phone = '0000000001';
    const { challengeId } = await store.request('POST', '/auth/phone/start', { phone });
    const verify = code => store.request('POST', '/auth/phone/verify', { challengeId, code });
    await expect(verify('000000')).rejects.toThrow();
    const result = await verify('123456');
    expect(result.user.phone).toBe(phone);
    expect(result.accessToken).toBeUndefined();
    await expect(verify('123456')).rejects.toThrow();
    expect(createStore().session().phone).not.toBe(phone);
  });

  test('sample delivery codes and partial orders can be exercised independently', async () => {
    const store = createStore();
    const [partial, delivery] = await get(store, '/orders');
    const code = '/orders/' + delivery.id + '/delivery-code';
    const original = await get(store, code);
    const updated = await call(store, 'POST', code + '/reissue');
    expect(updated.code).not.toBe(original.code);
    expect(await get(store, code)).toEqual(updated);
    const path = '/orders/' + partial.id + '/partial/';
    const accepted = await call(store, 'POST', path + 'accept');
    expect(accepted.items).toHaveLength(1);
    expect(accepted.totalAmountPaise).toBe(partial.totalAmountPaise - partial.items[1].lineTotalPaise);
    await expect(call(store, 'POST', path + 'retry')).rejects.toThrow();
    expect((await call(createStore(), 'POST', path + 'retry')).fulfillment.status).toBe('sourcing');
  });

  test('no fallback to login, notifications or live APIs', async () => {
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network'));
    try {
      const store = createStore();
      for (const url of ['/auth/otp/start', '/auth/refresh', '/users', '/wallet/webhook', '/unexpected']) {
        await expect(call(store, 'POST', url)).rejects.toThrow(/sample account/);
      }
      const chat = await call(store, 'POST', '/agent/chat', { messages: [{ content: 'spinach' }] });
      expect(chat.reply).toMatch(/spinach/);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
});

// Used exclusively by the separate /demo/ build. No network, credentials, timers,
// live account lookups or persistent storage. A new document starts a new store.
import catalog from './catalog.json';

export class ApiRequestError extends Error {}
export class NetworkError extends Error {}
const unavailable = () => { throw new ApiRequestError('This action is unavailable in the sample account.'); };
const now = () => new Date().toISOString();
const market = {
  id: 'demo-market', name: 'Mehdipatnam Rythu Bazaar', address: 'Hyderabad',
  distanceMeters: 0, isOpen: true, deliverable: true, openStalls: 3,
};
const products = catalog.map(p => ({ ...p, marketId: market.id, marketName: market.name }));

function quote(items) {
  if (!items?.length) return unavailable();
  const lines = items.map(({ productId, quantity }) => {
    const product = products.find(p => p.id === productId);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) return unavailable();
    const unitPricePaise = Math.round(product.price * 100);
    return { product: productId, productId, name: product.name, quantity, unitPricePaise, lineTotalPaise: unitPricePaise * quantity };
  });
  const subtotalPaise = lines.reduce((sum, line) => sum + line.lineTotalPaise, 0);
  const deliveryFeePaise = subtotalPaise < 30000 ? 2500 : 0;
  return { lines, subtotalPaise, deliveryFeePaise, totalPaise: subtotalPaise + deliveryFeePaise };
}

export function createStore() {
  const user = { id: 'sample-customer', role: 'customer', name: 'Demo Customer', phone: '0000000000',
    email: 'customer@example.com', status: 'active', createdAt: now() };
  const orders = [];
  const transactions = [];
  const intents = new Map();
  const schedules = [];
  let next = 1001;
  let balancePaise = 0;
  let proposal;
  function transfer(delta, reason) {
    if (!Number.isSafeInteger(delta) || !delta || balancePaise + delta < 0) {
      throw new ApiRequestError('Check your demo wallet balance and amount.');
    }
    balancePaise += delta;
    transactions.unshift({ id: String(next++), amountPaise: Math.abs(delta), type: delta > 0 ? 'credit' : 'debit',
      reason, createdAt: now(), balanceAfter: balancePaise / 100 });
  }
  function place({ items, address, paymentMethod }) {
    const { lines, subtotalPaise, deliveryFeePaise, totalPaise } = quote(items);
    if (!['cod', 'wallet'].includes(paymentMethod)) return unavailable();
    if (paymentMethod === 'wallet') transfer(-totalPaise, 'order_payment');
    const id = String(next++);
    const order = { id, orderNumber: 'DEMO-' + id, customerName: user.name, phone: user.phone, address,
      items: lines, subtotalPaise, deliveryFeePaise, totalAmountPaise: totalPaise,
      status: 'Pending', paymentMethod, paymentStatus: paymentMethod === 'wallet' ? 'paid' : 'pending',
      marketName: market.name, createdAt: now() };
    orders.unshift(order);
    return order;
  }
  transfer(200000, 'promotional_credit');
  const past = place({ items: products.slice(0, 3).map(p => ({ productId: p.id, quantity: 1 })),
    address: 'Demo Market Road, Hyderabad', paymentMethod: 'wallet' });
  past.status = 'Delivered';
  past.createdAt = new Date(Date.now() - 86400000).toISOString();
  transactions[0].createdAt = past.createdAt;
  transactions[1].createdAt = new Date(Date.now() - 86401000).toISOString();

  function handle(method, url, body = {}) {
    const path = url.split('?')[0];
    const key = method + ' ' + path;
    switch (key) {
      case 'GET /products':
      case 'GET /markets/demo-market/catalog':
        return products;
      case 'GET /markets/nearby': return [market];
      case 'GET /markets/demo-market': return market;
      case 'GET /markets/demo-market/price-history':
      case 'GET /shops/nearby':
      case 'POST /shops/nearby/coverage': return [];
      case 'GET /wallet': return { balancePaise, balance: balancePaise / 100, transactions };
      case 'POST /wallet/topup/create': {
        const amount = Math.round(body.amount * 100);
        if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 5000000) return unavailable();
        const id = 'sample-' + next++;
        intents.set(id, amount);
        return { isMock: true, razorpayOrderId: id, amountPaise: amount, currency: 'INR' };
      }
      case 'POST /wallet/topup/verify': {
        const amount = intents.get(body.razorpay_order_id);
        if (!amount) return unavailable();
        intents.delete(body.razorpay_order_id);
        transfer(amount, 'razorpay_topup');
        return { credited: true, balance: balancePaise / 100, balancePaise };
      }
      case 'GET /orders': return orders;
      case 'POST /orders': return place(body);
      case 'GET /schedules': return schedules;
      case 'POST /schedules': {
        const schedule = { ...body, items: quote(body.items).lines, id: String(next++), status: 'active',
          nextRunAt: new Date(Date.now() + 86400000).toISOString() };
        schedules.push(schedule);
        return schedule;
      }
      case 'GET /users/sample-customer': return user;
      case 'PATCH /users/sample-customer':
        if (body.name) user.name = body.name;
        if (body.email !== undefined) user.email = body.email;
        return user;
      case 'PUT /users/sample-customer/avatar':
        user.avatar = body;
        return user;
      case 'POST /agent/voice': return { intent: 'chat', reply: '' };
      case 'POST /agent/chat': {
        const spinach = /spinach|palak/i.test(body.messages?.at(-1)?.content);
        const items = [spinach ? products[0] : products[2], products[3]].map(p => ({ productId: p.id, quantity: 1 }));
        proposal = { ...quote(items), proposalId: 'preview-' + next++, expiresInMinutes: 10 };
        return { reply: spinach
          ? 'Sample recipe: soften sliced onions in oil, stir in washed spinach and cook until tender. Season with salt and lemon. Serve with rice.'
          : 'Sample recipe: sauté sliced onions until golden, add chopped tomatoes and simmer for 10 minutes. Season with salt and cumin. Serve with roti.',
          cards: [], proposedOrder: proposal };
      }
      case 'POST /agent/confirm-order': {
        if (!proposal || proposal.proposalId !== body.proposalId) return unavailable();
        const placed = place({ items: proposal.lines, address: body.address, paymentMethod: 'cod' });
        proposal = null;
        return { ...placed, totalAmount: placed.totalAmountPaise / 100 };
      }
      case 'POST /auth/logout':
      case 'POST /auth/logout-all':
        window.location.replace('/');
        return null;
      default: break;
    }
    const [, resource, id, action] = path.split('/');
    if (resource === 'orders' && method === 'PATCH' && action === 'status' && body.status === 'Cancelled') {
      const order = orders.find(o => o.id === id && o.status === 'Pending');
      if (!order) return unavailable();
      if (order.paymentStatus === 'paid') {
        transfer(order.totalAmountPaise, 'order_refund');
        order.paymentStatus = 'refunded';
      }
      order.status = 'Cancelled';
      return order;
    }
    if (resource === 'schedules') {
      const index = schedules.findIndex(s => s.id === id);
      if (index < 0) return unavailable();
      if (method === 'DELETE') return schedules.splice(index, 1)[0];
      if (method === 'GET' && action === 'orders') return [];
      if (method === 'PATCH') {
        schedules[index].status = body.status;
        return schedules[index];
      }
    }
    return unavailable();
  }
  return {
    session: () => ({ ...user }),
    request: async (method, url, body) => ({ data: structuredClone(handle(method, url, body)) }),
  };
}

const store = createStore();
export const refreshSession = async () => store.session();
export const onSessionChange = () => () => {};
export const isFeatureEnabled = key => key === 'scheduledOrders';
export const clearSession = () => {};
export const adoptSession = unavailable;
export const setAccessToken = unavailable;
export const api = {
  get: url => store.request('GET', url),
  post: (url, data) => store.request('POST', url, data),
  put: (url, data) => store.request('PUT', url, data),
  patch: (url, data) => store.request('PATCH', url, data),
  delete: url => store.request('DELETE', url),
};

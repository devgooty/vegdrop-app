import React, { useEffect, useState } from 'react';
import { Ticket, Plus } from 'lucide-react';
import { fetchCoupons, createCoupon, setCouponActive } from '../../../services/developer';

/**
 * Promo codes. Each credits a customer's wallet once, from the platform's
 * money — never a checkout discount, so sellers are paid exactly as before.
 * The "most it can cost" figure is amount x uses, so the cost of a code is
 * visible before it is issued.
 */
export default function CouponsView() {
  const [coupons, setCoupons] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ code: '', amount: '', maxRedemptions: '', expiresOn: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setError('');
      setCoupons(await fetchCoupons());
    } catch (err) {
      setError(err?.message || 'Failed to load codes.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const amount = Number(form.amount);
  const uses = Number(form.maxRedemptions);
  const valid = /^[A-Z0-9]{4,20}$/.test(form.code) && Number.isInteger(amount) && amount >= 1 && amount <= 500 && Number.isInteger(uses) && uses >= 1;

  const create = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      const expiresAt = form.expiresOn ? new Date(`${form.expiresOn}T23:59:59+05:30`).toISOString() : undefined;
      await createCoupon({ code: form.code, amount, maxRedemptions: uses, expiresAt });
      setForm({ code: '', amount: '', maxRedemptions: '', expiresOn: '' });
      await load();
    } catch (err) {
      setError(err?.message || 'Could not create the code.');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c) => {
    try {
      await setCouponActive(c.id, !c.active);
      await load();
    } catch (err) {
      setError(err?.message || 'Could not update the code.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
        <Ticket className="w-6 h-6 text-amber-500" /> Promo codes
      </h2>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">{error}</div>}

      <form onSubmit={create} className="bg-white border border-slate-200 rounded-2xl p-5 grid gap-3 sm:grid-cols-5 items-end">
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">Code</span>
          <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20) })} className="w-full border border-slate-200 rounded-lg px-3 py-2 font-mono" placeholder="FRESH50" />
        </label>
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">₹ per customer</span>
          <input type="number" min="1" max="500" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">Total uses</span>
          <input type="number" min="1" value={form.maxRedemptions} onChange={(e) => setForm({ ...form, maxRedemptions: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
        </label>
        <label className="text-sm">
          <span className="block text-slate-500 mb-1">Expires (optional)</span>
          <input type="date" value={form.expiresOn} onChange={(e) => setForm({ ...form, expiresOn: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2" />
        </label>
        <button type="submit" disabled={!valid || busy} className="flex items-center justify-center gap-1 bg-slate-900 text-white rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50">
          <Plus className="w-4 h-4" /> Create
        </button>
        {valid && (
          <p className="sm:col-span-5 text-sm text-amber-700">
            Most this code can cost: ₹{(amount * uses).toLocaleString('en-IN')}
          </p>
        )}
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-left">
            <tr>
              <th className="p-3">Code</th><th className="p-3">₹</th><th className="p-3">Used</th><th className="p-3">Expires</th><th className="p-3">Status</th><th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-slate-500">No codes yet.</td></tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="p-3 font-mono font-bold">{c.code}</td>
                <td className="p-3">{c.amount}</td>
                <td className="p-3">{c.redeemedCount} / {c.maxRedemptions}</td>
                <td className="p-3">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '—'}</td>
                <td className="p-3">{c.active ? <span className="text-emerald-700 font-semibold">Active</span> : <span className="text-slate-400">Off</span>}</td>
                <td className="p-3 text-right">
                  <button type="button" onClick={() => toggle(c)} className="text-sm font-semibold text-slate-700 underline">
                    {c.active ? 'Turn off' : 'Turn on'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

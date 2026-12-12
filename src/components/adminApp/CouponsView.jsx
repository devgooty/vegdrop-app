import React, { useEffect, useState } from 'react';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { createCoupon, fetchCoupons, updateCoupon } from '../../services/admin';

const EMPTY = {
  code: '',
  kind: 'percent',
  value: '',
  maxDiscount: '',
  minOrder: '',
  usageLimit: '',
  perUserLimit: '1',
  endsAt: '',
  firstOrderOnly: false,
  description: '',
};

/**
 * Create and switch off coupon codes.
 *
 * There is no delete: orders point at the coupon they used, so a code is
 * switched off instead, and its use count stays readable. The discount is
 * platform-funded — sellers are paid on full line prices — which is why a
 * maximum discount is worth setting on every percent coupon.
 */
export default function CouponsView() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setCoupons(await fetchCoupons());
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const num = (v) => (v === '' ? undefined : Number(v));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        code: form.code.trim().toUpperCase(),
        kind: form.kind,
        value: Number(form.value),
        perUserLimit: num(form.perUserLimit) ?? 1,
        firstOrderOnly: form.firstOrderOnly,
      };
      if (form.description.trim()) body.description = form.description.trim();
      if (form.maxDiscount !== '') body.maxDiscount = Number(form.maxDiscount);
      if (form.minOrder !== '') body.minOrder = Number(form.minOrder);
      if (form.usageLimit !== '') body.usageLimit = Number(form.usageLimit);
      if (form.endsAt) body.endsAt = new Date(`${form.endsAt}T23:59:59`).toISOString();
      const created = await createCoupon(body);
      setCoupons((list) => [created, ...list]);
      setForm(EMPTY);
    } catch (err) {
      setError(err?.message || 'Could not create the coupon.');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (coupon) => {
    try {
      const updated = await updateCoupon(coupon.id, { active: !coupon.active });
      setCoupons((list) => list.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      setError(err?.message || 'Could not update the coupon.');
    }
  };

  const input = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-500';
  const label = 'block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1';

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-black text-slate-900">New coupon</h2>
        <p className="mt-1 text-sm text-slate-500">
          The platform pays for the discount. Sellers are still paid full price.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="c-code">Code</label>
            <input id="c-code" className={`${input} uppercase`} value={form.code} onChange={set('code')} placeholder="FRESH50" required maxLength={24} />
          </div>
          <div>
            <label className={label} htmlFor="c-kind">Type</label>
            <select id="c-kind" className={input} value={form.kind} onChange={set('kind')}>
              <option value="percent">Percent off</option>
              <option value="flat">Rupees off</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="c-value">{form.kind === 'percent' ? 'Percent (1–100)' : 'Rupees off'}</label>
            <input id="c-value" type="number" min="1" step={form.kind === 'percent' ? '1' : '0.01'} max={form.kind === 'percent' ? '100' : undefined} className={input} value={form.value} onChange={set('value')} required />
          </div>
          {form.kind === 'percent' && (
            <div>
              <label className={label} htmlFor="c-max">Max discount ₹ (recommended)</label>
              <input id="c-max" type="number" min="0" className={input} value={form.maxDiscount} onChange={set('maxDiscount')} />
            </div>
          )}
          <div>
            <label className={label} htmlFor="c-min">Min basket ₹</label>
            <input id="c-min" type="number" min="0" className={input} value={form.minOrder} onChange={set('minOrder')} />
          </div>
          <div>
            <label className={label} htmlFor="c-limit">Total uses (blank = no limit)</label>
            <input id="c-limit" type="number" min="1" className={input} value={form.usageLimit} onChange={set('usageLimit')} />
          </div>
          <div>
            <label className={label} htmlFor="c-per">Uses per customer</label>
            <input id="c-per" type="number" min="1" max="100" className={input} value={form.perUserLimit} onChange={set('perUserLimit')} />
          </div>
          <div>
            <label className={label} htmlFor="c-ends">Last day (optional)</label>
            <input id="c-ends" type="date" className={input} value={form.endsAt} onChange={set('endsAt')} />
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="c-desc">Note (optional)</label>
            <input id="c-desc" className={input} value={form.description} onChange={set('description')} maxLength={140} />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={form.firstOrderOnly} onChange={set('firstOrderOnly')} />
            First order only
          </label>
        </div>

        {error && <p className="mt-4 text-sm font-semibold text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Create coupon
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="text-base font-black text-slate-900">Coupons</h2>
          <button type="button" onClick={load} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
        ) : coupons.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No coupons yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {coupons.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="font-black tracking-wide text-slate-900">{c.code}</p>
                  <p className="text-xs font-semibold text-slate-500">
                    {c.kind === 'percent' ? `${c.value}% off` : `₹${c.value / 100} off`}
                    {c.maxDiscount != null && ` · up to ₹${c.maxDiscount}`}
                    {c.minOrder > 0 && ` · min ₹${c.minOrder}`}
                    {c.firstOrderOnly && ' · first order'}
                    {c.endsAt && ` · until ${new Date(c.endsAt).toLocaleDateString()}`}
                  </p>
                  <p className="text-xs text-slate-400">
                    Used {c.usedCount}{c.usageLimit ? ` of ${c.usageLimit}` : ''} times
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {c.active ? 'On — tap to switch off' : 'Off — tap to switch on'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

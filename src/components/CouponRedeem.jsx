import { useState } from 'react';
import { Ticket } from 'lucide-react';
import { redeemCoupon } from '../services/wallet';
import { ApiRequestError } from '../services/apiClient';
import { useLanguage } from '../i18n/LanguageContext';

const ERRORS = {
  INVALID_COUPON: 'coupon.invalid',
  ALREADY_REDEEMED: 'coupon.used',
  COUPON_USED_UP: 'coupon.usedUp',
  COUPON_RATE_LIMITED: 'coupon.tooMany',
};

/**
 * "Have a promo code?" inside the wallet. A code adds money to the wallet,
 * once per customer — see server/models/Coupon.js for why it is a credit and
 * not a checkout discount.
 */
export default function CouponRedeem({ onRedeemed }) {
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || code.trim().length < 4) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await redeemCoupon(code);
      setMessage({ ok: true, text: t('coupon.added', { amount: res.credited }) });
      setCode('');
      onRedeemed?.(res);
    } catch (err) {
      const key = err instanceof ApiRequestError ? ERRORS[err.code] : null;
      setMessage({ ok: false, text: t(key || 'coupon.failed') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
      <p className="font-black text-gray-900 text-sm flex items-center gap-1.5 mb-2">
        <Ticket className="w-4 h-4 text-amber-600" /> {t('coupon.title')}
      </p>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20))}
          placeholder={t('coupon.placeholder')}
          autoCapitalize="characters"
          autoComplete="off"
          className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
        <button
          type="submit"
          disabled={busy || code.length < 4}
          className="bg-amber-500 text-white font-black text-sm px-4 rounded-xl disabled:opacity-50"
        >
          {t('coupon.apply')}
        </button>
      </div>
      {message && (
        <p className={`text-[12.5px] font-bold mt-2 ${message.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{message.text}</p>
      )}
    </form>
  );
}

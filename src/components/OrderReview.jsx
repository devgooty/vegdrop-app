import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { submitOrderReview } from '../services/orders';
import { ApiRequestError } from '../services/apiClient';

/**
 * Stars for a delivered order: the seller, and the rider if there was one.
 * Once only — the server refuses a second review (ALREADY_REVIEWED), and the
 * card switches to "Thanks" with what was given as soon as one lands.
 */
function Stars({ value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n}`}
          onClick={() => onChange(n)}
          className="p-1 -m-0.5 active:scale-90 transition-transform"
        >
          <Star className={`w-6 h-6 ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
        </button>
      ))}
    </div>
  );
}

export default function OrderReview({ order, onReviewed }) {
  const { t } = useLanguage();
  const [seller, setSeller] = useState(0);
  const [rider, setRider] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(order.review || null);

  if (done) {
    return (
      <div className="mt-3 text-[12.5px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2">
        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
        {t('review.thanks', { stars: done.seller })}
      </div>
    );
  }

  const hasRider = Boolean(order.assignedTo);

  const submit = async () => {
    if (!seller || busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await submitOrderReview(order.serverId, {
        seller,
        ...(hasRider && rider ? { rider } : {}),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      });
      setDone(updated.review || { seller });
      onReviewed?.(updated);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'ALREADY_REVIEWED') setDone({ seller });
      else setError(err instanceof ApiRequestError ? err.message : t('review.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 bg-white border border-gray-200 rounded-xl p-3 space-y-2.5">
      <p className="text-[13px] font-black text-gray-900">{t('review.title')}</p>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-gray-600">{order.shopName || order.marketName || t('review.seller')}</span>
        <Stars value={seller} onChange={setSeller} label={t('review.seller')} />
      </div>
      {hasRider && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-gray-600">{t('review.rider')}</span>
          <Stars value={rider} onChange={setRider} label={t('review.rider')} />
        </div>
      )}
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, 500))}
        rows={2}
        placeholder={t('review.commentPlaceholder')}
        className="w-full text-[13px] border border-gray-200 rounded-lg p-2 resize-none"
      />
      {error && <p className="text-[12px] text-rose-700 font-semibold">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={!seller || busy}
        className="w-full py-2.5 bg-[#0B7A37] text-white font-black text-xs rounded-xl disabled:opacity-50"
      >
        {busy ? t('review.sending') : t('review.submit')}
      </button>
    </div>
  );
}

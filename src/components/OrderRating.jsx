import { useState } from 'react';
import { Star } from 'lucide-react';
import { rateOrder } from '../services/orders';
import { ApiRequestError } from '../services/apiClient';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';

/**
 * Rate a delivered order: five stars and an optional note, once.
 *
 * These ratings are the only source of the stars shown on products (see
 * Product.rating on the server), so the control is deliberately simple and
 * appears only on the customer's own delivered orders. After it is sent, or
 * if the order already carries a rating, it shows what was given instead.
 */
export default function OrderRating({ order }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [given, setGiven] = useState(order.rating);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (given?.stars) {
    return (
      <div className="mt-3 flex items-center gap-1.5 text-[12.5px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
        <span>{t('orders.youRated')}</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={`w-3.5 h-3.5 ${n <= given.stars ? 'text-amber-500 fill-amber-500' : 'text-amber-200'}`} />
        ))}
      </div>
    );
  }

  const submit = async () => {
    if (!stars || busy) return;
    setBusy(true);
    try {
      const rating = await rateOrder(order.serverId || order.id, stars, comment);
      setGiven(rating);
      toast.success(t('orders.thanksForRating'));
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'ALREADY_RATED') {
        setGiven({ stars });
      } else {
        toast.error(t('orders.ratingFailed'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 bg-white border border-[#EAE3D2] rounded-xl p-3">
      <p className="text-[12.5px] font-black text-gray-700 mb-2">{t('orders.rateThisOrder')}</p>
      <div className="flex gap-1 mb-2" role="radiogroup" aria-label={t('orders.rateThisOrder')}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n}`}
            onClick={() => setStars(n)}
            className="p-1 active:scale-90 transition"
          >
            <Star className={`w-7 h-7 ${n <= stars ? 'text-amber-500 fill-amber-500' : 'text-gray-300'}`} />
          </button>
        ))}
      </div>
      {stars > 0 && (
        <>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value.slice(0, 500))}
            rows={2}
            placeholder={t('orders.ratingCommentPlaceholder')}
            className="w-full text-[13px] border border-gray-200 rounded-lg p-2 mb-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white text-[13px] font-black py-2 rounded-lg disabled:opacity-50"
          >
            {t('orders.submitRating')}
          </button>
        </>
      )}
    </div>
  );
}

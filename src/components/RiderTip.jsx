import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { tipRider } from '../services/orders';
import { ApiRequestError } from '../services/apiClient';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';

const AMOUNTS = [10, 20, 30, 50];

/**
 * Tip the rider after delivery, from the wallet. All of it goes to the rider
 * (routes/orders.js POST /:id/tip). Shown on delivered orders that had a
 * rider and carry no tip yet; afterwards it shows what was given.
 */
export default function RiderTip({ order }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [given, setGiven] = useState(order.tip);
  const [busy, setBusy] = useState(0);

  if (given) {
    return (
      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
        <HeartHandshake className="w-4 h-4" /> {t('tip.given', { amount: given })}
      </p>
    );
  }

  const send = async (amount) => {
    if (busy) return;
    setBusy(amount);
    try {
      const tip = await tipRider(order.serverId || order.id, amount);
      setGiven(tip.amount);
      toast.success(t('tip.thanks'));
    } catch (err) {
      const code = err instanceof ApiRequestError ? err.code : '';
      if (code === 'INSUFFICIENT_FUNDS') toast.error(t('tip.noBalance'));
      else if (code === 'ALREADY_TIPPED') setGiven(amount);
      else toast.error(t('tip.failed'));
    } finally {
      setBusy(0);
    }
  };

  return (
    <div className="mt-3 bg-white border border-[#EAE3D2] rounded-xl p-3">
      <p className="text-[12.5px] font-black text-gray-700 flex items-center gap-1.5">
        <HeartHandshake className="w-4 h-4 text-rose-500" /> {t('tip.title')}
      </p>
      <p className="text-[11.5px] text-gray-500 mb-2">{t('tip.sub')}</p>
      <div className="grid grid-cols-4 gap-2">
        {AMOUNTS.map((a) => (
          <button
            key={a}
            type="button"
            disabled={!!busy}
            onClick={() => send(a)}
            className={`py-1.5 rounded-lg border text-[13px] font-black transition active:scale-95 ${
              busy === a ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-rose-700 border-rose-200'
            } disabled:opacity-70`}
          >
            ₹{a}
          </button>
        ))}
      </div>
    </div>
  );
}

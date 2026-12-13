import { useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';
import { useFollowedProducts, followProduct, unfollowProduct } from '../services/stockAlerts';

/**
 * Shown in place of "Sold out". Tapping follows the product; the customer is
 * told when it is back the next time the app opens (services/stockAlerts.js).
 * A guest is asked to sign in, since alerts belong to an account.
 */
export default function NotifyMeButton({ productId, className = '' }) {
  const { t } = useLanguage();
  const toast = useToast();
  const followed = useFollowedProducts();
  const [busy, setBusy] = useState(false);
  const on = !!followed?.has(String(productId));

  const tap = async (e) => {
    e.stopPropagation();
    if (busy) return;
    if (!followed) {
      toast.info(t('stockAlert.signIn'));
      return;
    }
    setBusy(true);
    try {
      if (on) {
        await unfollowProduct(productId);
      } else {
        await followProduct(productId);
        toast.success(t('stockAlert.following'));
      }
    } catch (err) {
      toast.error(err?.code === 'TOO_MANY_ALERTS' ? t('stockAlert.tooMany') : t('stockAlert.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={tap}
      disabled={busy}
      aria-pressed={on}
      className={`flex items-center gap-1 font-bold px-2 py-1 rounded-xl text-[11.5px] border transition active:scale-95 ${
        on ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-white text-[#1B4D3E] border-[#1B4D3E]/40'
      } ${className}`}
    >
      {on ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
      {on ? t('stockAlert.on') : t('stockAlert.notifyMe')}
    </button>
  );
}

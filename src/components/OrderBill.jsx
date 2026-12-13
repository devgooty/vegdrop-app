import { createPortal } from 'react-dom';
import { Receipt, Share2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';
import { useBackLayer } from '../hooks/useBackLayer';
import { dateLocale } from '../i18n/catalog';

/**
 * An itemised bill for one order, built only from what the server returned
 * (every price on an order is recomputed server-side at checkout, so these are
 * the amounts actually charged). It is a receipt, not a GST tax invoice: that
 * needs the seller's GSTIN and HSN codes, which this app does not hold yet.
 *
 * Shared as plain text through the phone's share sheet, or copied where there
 * is none — window.print does nothing inside the Android WebView, and text
 * goes everywhere a customer would send a bill.
 */
function rupees(n) {
  return `₹${Number(n || 0).toFixed(2)}`;
}

export function billText(order, t, locale) {
  const lines = [
    `VegDrop — ${t('bill.title')}`,
    `${t('bill.order')}: #${order.id}`,
    `${t('bill.date')}: ${new Date(order.timestamp).toLocaleString(locale)}`,
    '',
    ...order.items.map((i) => `${i.quantity} x ${i.name}  ${rupees(i.price * i.quantity)}`),
    '',
    `${t('bill.subtotal')}: ${rupees(order.subtotal)}`,
    `${t('bill.delivery')}: ${rupees(order.deliveryFee)}`,
    `${t('bill.total')}: ${rupees(order.totalAmount)}`,
    `${t('bill.paidBy')}: ${order.paymentMethod === 'cod' ? t('bill.cod') : t('bill.wallet')}`,
  ];
  if (order.tip) lines.push(`${t('bill.tip')}: ${rupees(order.tip)}`);
  return lines.join('\n');
}

export default function OrderBill({ order, onClose }) {
  const { t, language } = useLanguage();
  const toast = useToast();
  useBackLayer(true, onClose);
  const locale = dateLocale(language);

  const share = async () => {
    const text = billText(order, t, locale);
    try {
      if (navigator.share) {
        await navigator.share({ title: `VegDrop #${order.id}`, text });
      } else {
        await navigator.clipboard.writeText(text);
        toast.success(t('bill.copied'));
      }
    } catch (err) {
      if (err?.name !== 'AbortError') toast.error(t('bill.shareFailed'));
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 z-[2000] flex items-end justify-center" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <p className="font-black text-lg flex items-center gap-2"><Receipt className="w-5 h-5 text-emerald-700" /> {t('bill.title')}</p>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full bg-gray-100" aria-label={t('bill.close')}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[13px] text-gray-600">{t('bill.order')}: <b>#{order.id}</b></p>
        <p className="text-[13px] text-gray-600 mb-3">{new Date(order.timestamp).toLocaleString(locale)}</p>

        <div className="border-t border-dashed border-gray-300 py-2 space-y-1">
          {order.items.map((i) => (
            <div key={`${i.id}-${i.name}`} className="flex justify-between text-[13.5px]">
              <span className="text-gray-800">{i.quantity} × {i.name}</span>
              <span className="font-semibold">{rupees(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-gray-300 pt-2 space-y-1 text-[13.5px]">
          <div className="flex justify-between"><span>{t('bill.subtotal')}</span><span>{rupees(order.subtotal)}</span></div>
          <div className="flex justify-between"><span>{t('bill.delivery')}</span><span>{rupees(order.deliveryFee)}</span></div>
          <div className="flex justify-between font-black text-[15px]"><span>{t('bill.total')}</span><span>{rupees(order.totalAmount)}</span></div>
          <div className="flex justify-between text-gray-600">
            <span>{t('bill.paidBy')}</span><span>{order.paymentMethod === 'cod' ? t('bill.cod') : t('bill.wallet')}</span>
          </div>
          {order.tip ? (
            <div className="flex justify-between text-gray-600"><span>{t('bill.tip')}</span><span>{rupees(order.tip)}</span></div>
          ) : null}
        </div>
        <p className="text-[11px] text-gray-400 mt-3">{t('bill.notGst')}</p>

        <button
          type="button"
          onClick={share}
          className="mt-4 w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-black text-[14px] py-3 rounded-xl active:scale-[0.98]"
        >
          <Share2 className="w-4 h-4" /> {t('bill.share')}
        </button>
      </div>
    </div>,
    document.body
  );
}

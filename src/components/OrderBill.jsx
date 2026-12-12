import React from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { dateLocale } from '../i18n/catalog';

/**
 * The bill for one order: what was bought, at what price, and what was paid.
 *
 * Drawn entirely from the order the customer already has; there is no separate
 * invoice record to drift from it. It is a receipt, not a GST tax invoice: the
 * sellers on this platform are mostly unregistered stalls, and a document that
 * looks like a tax invoice without a GSTIN on it is worse than one that says
 * plainly what it is.
 *
 * Portalled to document.body because the Orders tab renders inside
 * PageTransition, whose transform would otherwise centre this "full-screen"
 * sheet on the whole page instead of the viewport (see CLAUDE.md).
 *
 * Print is offered only where it works. Android's WebView has no print, so in
 * the app the screen itself is the bill (a screenshot is how people keep one).
 */
const rupees = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const canPrint = () =>
  typeof window !== 'undefined' &&
  typeof window.print === 'function' &&
  !window.Capacitor?.isNativePlatform?.();

export default function OrderBill({ order, onClose }) {
  const { t, language } = useLanguage();
  if (!order) return null;

  const placed = new Date(order.timestamp || Date.now()).toLocaleString(dateLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const seller = order.shopName || order.marketName || 'VegDrop';
  const method = String(order.paymentMethod || '').toLowerCase() === 'wallet' ? 'VegWallet' : t('bill.cod');
  const paid = order.paymentStatus === 'paid';

  return createPortal(
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('bill.title')}>
      <div className="vd-bill bg-white w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-gray-900">{t('bill.title')}</h2>
            <p className="text-xs font-semibold text-gray-500">{t('bill.notTaxInvoice')}</p>
          </div>
          <button onClick={onClose} className="vd-bill-hide p-2 -m-2 text-gray-500" aria-label={t('common.close')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-[12.5px]">
          <dt className="text-gray-500 font-semibold">{t('bill.order')}</dt>
          <dd className="text-right font-bold text-gray-900 break-all">{order.id}</dd>
          <dt className="text-gray-500 font-semibold">{t('bill.date')}</dt>
          <dd className="text-right font-bold text-gray-900">{placed}</dd>
          <dt className="text-gray-500 font-semibold">{t('bill.seller')}</dt>
          <dd className="text-right font-bold text-gray-900">{seller}</dd>
          <dt className="text-gray-500 font-semibold">{t('bill.deliverTo')}</dt>
          <dd className="text-right font-bold text-gray-900">{order.customerName}{order.address ? `, ${order.address}` : ''}</dd>
        </dl>

        <table className="mt-4 w-full text-[12.5px]">
          <thead>
            <tr className="text-gray-500 border-b border-gray-200">
              <th className="text-left font-semibold py-1.5">{t('bill.item')}</th>
              <th className="text-right font-semibold py-1.5">{t('bill.qty')}</th>
              <th className="text-right font-semibold py-1.5">{t('bill.amount')}</th>
            </tr>
          </thead>
          <tbody>
            {(order.items || []).map((item, i) => (
              <tr key={`${item.id}-${i}`} className="border-b border-gray-100">
                <td className="py-1.5 pr-2 text-gray-900 font-semibold">
                  {item.name}
                  <span className="block text-[11.5px] text-gray-400 font-medium">{rupees(item.price)} {t('bill.each')}</span>
                </td>
                <td className="py-1.5 text-right text-gray-900">{item.quantity}</td>
                <td className="py-1.5 text-right text-gray-900 font-bold">{rupees(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-3 space-y-1 text-[12.5px]">
          <div className="flex justify-between"><dt className="text-gray-500">{t('bill.subtotal')}</dt><dd className="font-semibold">{rupees(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-500">{t('bill.deliveryFee')}</dt><dd className="font-semibold">{order.deliveryFee > 0 ? rupees(order.deliveryFee) : t('bill.free')}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-700"><dt>{t('bill.discount')}{order.couponCode ? ` (${order.couponCode})` : ''}</dt><dd className="font-semibold">−{rupees(order.discount)}</dd></div>
          )}
          <div className="flex justify-between pt-2 border-t border-gray-200 text-sm"><dt className="font-black text-gray-900">{t('bill.total')}</dt><dd className="font-black text-gray-900">{rupees(order.totalAmount)}</dd></div>
          <div className="flex justify-between"><dt className="text-gray-500">{t('bill.payment')}</dt><dd className="font-semibold">{method} · {paid ? t('bill.paid') : t('bill.unpaid')}</dd></div>
        </dl>

        {canPrint() && (
          <button
            onClick={() => window.print()}
            className="vd-bill-hide mt-5 w-full py-3 rounded-xl bg-[#0B7A37] text-white font-black text-sm flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" /> {t('bill.print')}
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}

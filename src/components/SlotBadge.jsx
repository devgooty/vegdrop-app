import React from 'react';
import { Clock } from 'lucide-react';
import { formatSlot } from '../services/orders';
import { useLanguage } from '../i18n/LanguageContext';
import { dateLocale } from '../i18n/catalog';

/**
 * The booked delivery window on an order card. Renders nothing for an
 * "as soon as possible" order, which is every order placed before slots
 * existed, so older cards look exactly as they did.
 */
export default function SlotBadge({ slot, className = '' }) {
  const { t, language } = useLanguage();
  if (!slot?.start) return null;
  const label = formatSlot(slot, {
    today: t('cart.slotToday'),
    tomorrow: t('cart.slotTomorrow'),
    locale: dateLocale(language),
  });
  return (
    <p className={`flex items-center gap-1 text-[12px] font-bold text-amber-700 ${className}`}>
      <Clock className="w-3.5 h-3.5 shrink-0" />
      {t('orders.slotLabel', { slot: label })}
    </p>
  );
}

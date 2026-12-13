import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteMyAccount } from '../services/users';
import { ApiRequestError } from '../services/apiClient';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';

/**
 * "Delete my account" for the shopkeeper and rider apps.
 *
 * Google Play requires every app that creates accounts to offer deletion
 * inside the app, and the shopkeeper and delivery APKs are separate listings —
 * the customer app's button does not count for them. The customer app has its
 * own handler in `App.jsx` because it also clears the cart and the tab; the
 * server rules are the same (`POST /users/me/delete`).
 *
 * `onDeleted` is the app's sign-out: the server has already ended every
 * session, so all that is left is to clear the screen.
 */
const MESSAGE_BY_CODE = {
  SELF_DELETE_NOT_ALLOWED: 'toast.deleteNeedsAdmin',
  ACCOUNT_HAS_OPEN_ORDERS: 'toast.deleteOpenOrders',
  WALLET_NOT_EMPTY: 'toast.deleteWalletNotEmpty',
  EARNINGS_PENDING: 'toast.deleteEarningsPending',
};

export default function DeleteAccountButton({ onDeleted, className = '' }) {
  const { t } = useLanguage();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy || !window.confirm(t('toast.confirmDeleteAccount'))) return;
    setBusy(true);
    try {
      await deleteMyAccount();
    } catch (err) {
      toast.error(t((err instanceof ApiRequestError && MESSAGE_BY_CODE[err.code]) || 'toast.deleteFailed'));
      setBusy(false);
      return;
    }
    toast.warning(t('toast.accountDeleted'));
    await onDeleted?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`w-full text-red-600 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 text-sm disabled:opacity-50 ${className}`}
    >
      <Trash2 className="w-4 h-4" /> {t('account.deleteAccount')}
    </button>
  );
}

import { useState } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { fetchOrderIssue, reportOrderIssue } from '../services/orders';
import { ApiRequestError } from '../services/apiClient';
import { useLanguage } from '../i18n/LanguageContext';
import { useToast } from './Toast';

const KINDS = ['missing', 'damaged', 'wrong_item', 'quality', 'other'];

/**
 * "Report a problem" on a delivered order. The server decides everything —
 * own order, delivered, within 48 hours, once (models/OrderIssue.js) — so this
 * only collects the report and shows what came of it. The existing report is
 * fetched when the panel is first opened, not with every order list poll.
 */
export default function OrderIssueReport({ order }) {
  const { t } = useLanguage();
  const toast = useToast();
  const orderId = order.serverId || order.id;
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [issue, setIssue] = useState(null);
  const [kind, setKind] = useState('');
  const [picked, setPicked] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) {
      try {
        setIssue(await fetchOrderIssue(orderId));
      } catch {
        /* the form still works; a duplicate is refused by the server */
      }
      setLoaded(true);
    }
  };

  const submit = async () => {
    if (!kind || busy) return;
    if (kind === 'other' && !note.trim()) {
      toast.warning(t('issue.noteNeeded'));
      return;
    }
    setBusy(true);
    try {
      const items = Object.entries(picked)
        .filter(([, on]) => on)
        .map(([productId]) => ({ productId, quantity: order.items.find((i) => String(i.id) === productId)?.quantity || 1 }));
      setIssue(await reportOrderIssue(orderId, { kind, note, items }));
      toast.success(t('issue.sent'));
    } catch (err) {
      const code = err instanceof ApiRequestError ? err.code : '';
      if (code === 'ALREADY_REPORTED') setIssue(await fetchOrderIssue(orderId).catch(() => null));
      else if (code === 'ISSUE_WINDOW_CLOSED') toast.error(t('issue.windowClosed'));
      else toast.error(t('issue.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-[12.5px] font-bold text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2"
      >
        <span className="flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-orange-500" /> {t('issue.report')}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && loaded && issue && (
        <div className="mt-2 text-[12.5px] bg-orange-50 border border-orange-200 rounded-xl p-3">
          <p className="font-black text-orange-900">{t(`issue.kind.${issue.kind}`)}</p>
          <p className="text-orange-800 mt-1">{t(`issue.status.${issue.status}`)}</p>
          {issue.resolution?.refund > 0 && (
            <p className="text-emerald-700 font-bold mt-1">{t('issue.refunded', { amount: issue.resolution.refund })}</p>
          )}
          {issue.resolution?.note && <p className="text-gray-700 mt-1">{issue.resolution.note}</p>}
        </div>
      )}

      {open && loaded && !issue && (
        <div className="mt-2 bg-white border border-[#EAE3D2] rounded-xl p-3">
          <p className="text-[12.5px] font-black text-gray-700 mb-2">{t('issue.whatWentWrong')}</p>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={`text-[12px] font-bold px-2.5 py-1.5 rounded-full border transition ${kind === k ? 'bg-orange-500 text-white border-orange-500' : 'bg-white text-gray-700 border-gray-200'}`}
              >
                {t(`issue.kind.${k}`)}
              </button>
            ))}
          </div>
          {kind && ['missing', 'damaged', 'wrong_item', 'quality'].includes(kind) && order.items?.length > 0 && (
            <div className="mb-3 space-y-1">
              <p className="text-[11.5px] font-bold text-gray-500">{t('issue.whichItems')}</p>
              {order.items.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-[12.5px] text-gray-700">
                  <input
                    type="checkbox"
                    checked={!!picked[String(item.id)]}
                    onChange={(e) => setPicked((p) => ({ ...p, [String(item.id)]: e.target.checked }))}
                    className="accent-orange-500"
                  />
                  {item.quantity}x {item.name}
                </label>
              ))}
            </div>
          )}
          {kind && (
            <>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 1000))}
                rows={2}
                placeholder={t('issue.notePlaceholder')}
                className="w-full text-[13px] border border-gray-200 rounded-lg p-2 mb-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-[13px] font-black py-2 rounded-lg"
              >
                {t('issue.send')}
              </button>
              <p className="text-[11px] text-gray-500 mt-2">{t('issue.within48h')}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

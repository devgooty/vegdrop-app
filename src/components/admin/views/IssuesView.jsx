import React, { useEffect, useState } from 'react';
import { MessageSquareWarning, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { fetchOrderIssues, resolveOrderIssue } from '../../../services/developer';

const KIND_LABELS = {
  missing: 'Item missing',
  damaged: 'Damaged',
  wrong_item: 'Wrong item',
  quality: 'Not fresh',
  other: 'Other',
};

/**
 * Customer problem reports. A refund goes to the customer's VegDrop wallet,
 * once, and never above what the order cost — the server enforces both.
 */
export default function IssuesView() {
  const [filter, setFilter] = useState('open');
  const [data, setData] = useState({ issues: [], total: 0, open: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      setData(await fetchOrderIssues(filter));
    } catch (err) {
      setError(err?.message || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  const setDraft = (id, patch) => setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));

  const settle = async (issue, status) => {
    const draft = drafts[issue.id] || {};
    const refund = status === 'resolved' ? Number(draft.refund || 0) : 0;
    if (Number.isNaN(refund) || refund < 0) return;
    setBusyId(issue.id);
    try {
      await resolveOrderIssue(issue.id, { status, note: draft.note || '', refund });
      await load();
    } catch (err) {
      setError(err?.message || 'Could not settle the report.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquareWarning className="w-6 h-6 text-orange-500" /> Problem reports
          </h2>
          <p className="text-sm text-slate-500">{data.open} open · {data.total} shown in this filter</p>
        </div>
        <div className="flex items-center gap-2">
          {['open', 'resolved', 'rejected'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border ${filter === s ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'}`}
            >
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
          <button type="button" onClick={load} className="p-2 rounded-lg border border-slate-200 bg-white" aria-label="Refresh">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">{error}</div>}

      {!loading && data.issues.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">No {filter} reports.</div>
      )}

      <div className="space-y-4">
        {data.issues.map((issue) => (
          <div key={issue.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold text-slate-900">
                  {KIND_LABELS[issue.kind] || issue.kind} · #{issue.order?.orderNumber}
                </p>
                <p className="text-sm text-slate-500">
                  {issue.customer?.name || 'Customer'} · {issue.customer?.phone} · ₹{issue.order?.total} ({issue.order?.paymentMethod})
                </p>
              </div>
              <span className="text-xs text-slate-400">{new Date(issue.createdAt).toLocaleString()}</span>
            </div>
            {issue.items?.length > 0 && (
              <p className="text-sm text-slate-700 mt-2">Items: {issue.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}</p>
            )}
            {issue.note && <p className="text-sm text-slate-700 mt-2 bg-slate-50 rounded-lg p-2">“{issue.note}”</p>}

            {issue.status === 'open' ? (
              <div className="mt-4 grid gap-2 sm:grid-cols-[120px_1fr_auto_auto]">
                <input
                  type="number"
                  min="0"
                  step="1"
                  max={issue.order?.total}
                  placeholder="Refund ₹"
                  value={drafts[issue.id]?.refund ?? ''}
                  onChange={(e) => setDraft(issue.id, { refund: e.target.value })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Note to customer (optional)"
                  value={drafts[issue.id]?.note ?? ''}
                  onChange={(e) => setDraft(issue.id, { note: e.target.value.slice(0, 1000) })}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={busyId === issue.id}
                  onClick={() => settle(issue, 'resolved')}
                  className="flex items-center justify-center gap-1 bg-emerald-600 text-white rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" /> Resolve
                </button>
                <button
                  type="button"
                  disabled={busyId === issue.id}
                  onClick={() => settle(issue, 'rejected')}
                  className="flex items-center justify-center gap-1 bg-white text-rose-700 border border-rose-200 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              </div>
            ) : (
              <p className="text-sm mt-3 text-slate-600">
                {issue.status === 'resolved' ? 'Resolved' : 'Rejected'}
                {issue.resolution?.refund > 0 ? ` · ₹${issue.resolution.refund} refunded to wallet` : ''}
                {issue.resolution?.note ? ` · ${issue.resolution.note}` : ''}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

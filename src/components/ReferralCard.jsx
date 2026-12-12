import React, { useEffect, useState } from 'react';
import { Gift, Copy, Share2 } from 'lucide-react';
import { claimReferral, fetchReferral } from '../services/orders';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * Invite a friend. Hidden entirely while the server says referrals are off
 * (REFERRAL_REWARD_PAISE=0), so the card never promises money nobody pays.
 *
 * The reward lands when the friend's first order is DELIVERED; the copy says
 * so, because "you both get ₹50" read as instant would be a broken promise
 * the moment a friend signs up and checks their wallet.
 */
export default function ReferralCard() {
  const { t } = useLanguage();
  const [info, setInfo] = useState(null);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchReferral()
      .then((data) => alive && setInfo(data))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, []);

  if (!info?.enabled) return null;

  const reward = Math.round(info.rewardPaise / 100);
  const link = `${window.location.origin}/?ref=${encodeURIComponent(info.code)}`;

  const share = async () => {
    const text = t('referral.shareText', { reward, code: info.code });
    if (navigator.share) {
      try {
        await navigator.share({ title: 'VegDrop', text, url: link });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${link}`);
      setMessage(t('referral.copied'));
    } catch {
      setMessage(info.code);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await claimReferral(code.trim());
      setInfo((prev) => ({ ...prev, canClaim: false }));
      setMessage(t('referral.claimed', { reward }));
    } catch (err) {
      setMessage(err?.message || t('referral.invalid'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Gift className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[14.5px] font-black text-emerald-900">{t('referral.title', { reward })}</p>
          <p className="mt-0.5 text-[12.5px] text-emerald-800">{t('referral.sub')}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="flex-1 rounded-xl border border-dashed border-emerald-400 bg-white px-3 py-2 text-center font-black tracking-[0.2em] text-emerald-900">
          {info.code}
        </span>
        <button
          type="button"
          onClick={share}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-[12.5px] font-black text-white"
        >
          {navigator.share ? <Share2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {t('referral.invite')}
        </button>
      </div>

      {info.referred > 0 && (
        <p className="mt-2 text-[12px] font-semibold text-emerald-800">
          {t('referral.stats', { referred: info.referred, rewarded: info.rewarded })}
        </p>
      )}

      {info.canClaim && (
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t('referral.enterCode')}
            maxLength={16}
            className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[13px] font-semibold uppercase outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={code.trim().length < 4 || busy}
            className="rounded-xl border border-emerald-700 px-3 text-[12.5px] font-black text-emerald-800 disabled:opacity-40"
          >
            {t('referral.add')}
          </button>
        </form>
      )}

      {message && <p className="mt-2 text-[12px] font-medium text-emerald-900">{message}</p>}
    </div>
  );
}

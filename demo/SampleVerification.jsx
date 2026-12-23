import React from 'react';
import { api } from './client';

// The real verification panel opens a messaging app. Keep this flow local.
export default function SampleVerification({ phone, onVerified }) {
  async function simulate() {
    const { challengeId } = await api.post('/auth/phone/start', { phone });
    onVerified(await api.post('/auth/phone/verify', { challengeId, code: '123456' }));
  }
  return <div className="space-y-3 text-sm">
    <p>In the live app you send a verification message from the new number. This demo sends nothing.</p>
    <button type="button" className="rounded-xl bg-emerald-800 px-4 py-3 font-bold text-white" onClick={simulate}>
      Simulate verification
    </button>
  </div>;
}

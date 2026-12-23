import React from 'react';
import { createPortal } from 'react-dom';

export default function SampleAddress({ onConfirm, onClose }) {
  const places = [
    ['Demo Market Road', 17.3947, 78.4383],
    ['Sample Garden Lane', 17.396, 78.439],
    ['Demo Park Street', 17.395, 78.437],
  ];
  return createPortal(
    <div className="fixed inset-0 z-[11000] grid place-items-center bg-black/50 p-5">
      <section role="dialog" aria-modal="true" aria-label="Demo delivery address"
        className="w-full max-w-sm rounded-3xl bg-white p-5 text-slate-900 shadow-xl">
        <h2 className="text-xl font-bold">Choose a sample address</h2>
        <p className="my-3 text-sm">The demo uses sample addresses in Mehdipatnam, Hyderabad. Exit demo to try the live map.</p>
        {places.map(([street, lat, lng]) => (
          <button key={street} className="my-1 w-full rounded-xl bg-emerald-50 p-4 text-left font-bold text-emerald-900"
            onClick={() => onConfirm(street + ', Mehdipatnam, Hyderabad', null, { lat, lng })}>
            {street}
          </button>
        ))}
        <button className="mt-3 w-full p-2 font-semibold" onClick={onClose}>Cancel</button>
      </section>
    </div>, document.body);
}

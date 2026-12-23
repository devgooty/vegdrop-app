// Everything in this document is disposable, including the address and chat.
// Initialize before importing React or any modules that read storage at import time.
function memoryStore() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(String(key)) ?? null,
    setItem: (key, value) => data.set(String(key), String(value)),
    removeItem: key => data.delete(String(key)),
    clear: () => data.clear(),
  };
}
globalThis.demoLocal = memoryStore();
globalThis.demoSession = memoryStore();
globalThis.demoLocal.setItem('vegdrop_customer_location', 'Demo Market Road, Mehdipatnam, Hyderabad');
globalThis.demoLocal.setItem('vegdrop_customer_coords', JSON.stringify({ lat: 17.3947, lng: 78.4383 }));
globalThis.demoSession.setItem('vegdrop_location_sheet_shown', '1');
// A restored page must never resurrect a prior reviewer's data.
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
import('./customer.jsx');

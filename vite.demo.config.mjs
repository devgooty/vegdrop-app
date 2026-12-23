import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const here = file => fileURLToPath(new URL(file, import.meta.url));

// Build a second, standalone customer page. Never add a demo switch to live auth.
// Keep its chunks separate even when both builds contain a module of the same name.
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'verify-demo-boundary',
    generateBundle(_, files) {
      const ids = Object.values(files).flatMap(f => Object.keys(f.modules || {}));
      if (!ids.some(id => id.endsWith('/demo/client.js')) ||
          ids.some(id => id.endsWith('/services/apiClient.js'))) {
        this.error('Demo build must contain only the sample API adapter');
      }
    },
  }],
  publicDir: false,
  envDir: false,
  resolve: {
    alias: [
      { find: /^\.\/MapLocationPicker$/, replacement: here('./demo/SampleAddress.jsx') },
      { find: /^\.\/(?:components\/)?ReverseOtpPanel$/, replacement: here('./demo/SampleVerification.jsx') },
      { find: /^(?:\.\.?\/)+(?:services\/)?apiClient(?:\.js)?$/, replacement: here('./demo/client.js') },
    ],
  },
  define: {
    'window.localStorage': 'globalThis.demoLocal',
    'localStorage': 'globalThis.demoLocal',
    'globalThis.localStorage': 'globalThis.demoLocal',
    'window.sessionStorage': 'globalThis.demoSession',
    'sessionStorage': 'globalThis.demoSession',
    'globalThis.sessionStorage': 'globalThis.demoSession',
    'window.Capacitor': 'undefined',
    'window.SpeechRecognition': 'undefined',
    'window.webkitSpeechRecognition': 'undefined',
    'navigator.geolocation': 'undefined',
    'navigator.mediaDevices': 'undefined',
  },
  build: {
    emptyOutDir: false,
    assetsDir: 'demo/assets',
    rollupOptions: { input: here('./demo/index.html') },
  },
});

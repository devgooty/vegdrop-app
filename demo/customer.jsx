import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/App';
import ErrorBoundary from '../src/components/ErrorBoundary';
import { ToastProvider } from '../src/components/Toast';
import { LanguageProvider } from '../src/i18n/LanguageContext';
import '../src/index.css';
import './demo.css';

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <LanguageProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </LanguageProvider>
  </ErrorBoundary>
);
const bar = document.createElement('aside');
bar.className = 'sample-bar';
bar.textContent = 'Demo · No real payments or deliveries';
const exit = document.createElement('a');
exit.href = '/';
exit.textContent = 'Exit demo';
bar.appendChild(exit);
document.body.appendChild(bar);

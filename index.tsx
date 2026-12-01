
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { startUpdateWatch } from './utils/updater';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// PWA: register the service worker only in production builds,
// so the dev server is never affected by stale caches.
// Pick up a newer build instead of sitting on a cached one forever — also when
// the user returns to a tab that has been open for weeks.
startUpdateWatch(__BUILD_ID__);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    // Relative to the document, so the worker's scope follows the app whether it
    // is served from a domain root or from a subdirectory.
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href).catch(() => {
      /* offline support is optional — the app works without it */
    });
  });
}

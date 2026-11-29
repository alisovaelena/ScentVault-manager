/**
 * Self-update check.
 *
 * An installed PWA can keep serving a cached build for weeks — one device sat
 * on a five-week-old version and quietly missed every fix. On start the app
 * asks the server which build it publishes (version.txt, written at build
 * time) and compares it with the build actually running. If they differ, the
 * service worker and its caches are dropped and the page reloads once.
 *
 * Safety: the reload is attempted at most once per tab session, so a server
 * that keeps answering with an unexpected value can never cause a reload loop.
 */
const TRIED_KEY = 'sv_update_attempted';

export async function checkForUpdate(currentBuildId: string): Promise<void> {
  if (!import.meta.env.PROD) return;
  try {
    if (sessionStorage.getItem(TRIED_KEY)) return;

    // Unique URL instead of cache:'no-store' — some older iOS builds fail
    // outright on no-store, while a changing query string always goes out.
    const resp = await fetch(`/version.txt?v=${Date.now()}`);
    if (!resp.ok) return;
    const latest = (await resp.text()).trim();
    if (!latest || latest === currentBuildId) return;

    sessionStorage.setItem(TRIED_KEY, '1');

    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    location.reload();
  } catch {
    /* offline or blocked — keep running the version we have */
  }
}

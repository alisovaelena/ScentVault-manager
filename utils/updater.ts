/**
 * Self-update check.
 *
 * A tab (or an installed PWA) keeps running the JavaScript it loaded when it
 * was opened. One that is never closed — a phone tab left open for weeks —
 * therefore stays on an old build forever, and switching back to it makes the
 * app look like it rolled back to an older version.
 *
 * So the check runs on load AND every time the app becomes visible again, not
 * just once at startup: the version published by the server (version.txt,
 * written at build time) is compared with the build actually running, and on a
 * mismatch the service worker and its caches are dropped and the page reloads.
 *
 * Loop safety: the version we already reloaded for is remembered for the tab
 * session, so a server answering with something unexpected can cause at most
 * one reload per published version.
 */
const TARGET_KEY = 'sv_update_target';
const MIN_INTERVAL_MS = 60_000;

let lastCheck = 0;

export async function checkForUpdate(currentBuildId: string, force = false): Promise<void> {
  if (!import.meta.env.PROD) return;
  if (!force && Date.now() - lastCheck < MIN_INTERVAL_MS) return;
  lastCheck = Date.now();
  try {
    // Unique URL instead of cache:'no-store' — some older iOS builds fail
    // outright on no-store, while a changing query string always goes out.
    const url = new URL('version.txt', document.baseURI);
    url.searchParams.set('v', String(Date.now()));
    const resp = await fetch(url.href);
    if (!resp.ok) return;
    const latest = (await resp.text()).trim();
    if (!latest || latest === currentBuildId) return;
    if (sessionStorage.getItem(TARGET_KEY) === latest) return; // already reloaded for this one

    sessionStorage.setItem(TARGET_KEY, latest);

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

/** Checks now, whenever the app is brought back to the foreground, and hourly. */
export function startUpdateWatch(currentBuildId: string): void {
  checkForUpdate(currentBuildId, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate(currentBuildId);
  });
  window.addEventListener('focus', () => checkForUpdate(currentBuildId));
  window.setInterval(() => checkForUpdate(currentBuildId), 60 * 60 * 1000);
}

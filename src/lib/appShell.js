/**
 * Which separate Android app (if any) this page is running inside.
 *
 * The customer, shopkeeper and delivery APKs are one Android project with three
 * product flavours (android/app/build.gradle). All three load the same live
 * site — the refresh cookie lives on that origin, see "Android app" in
 * CLAUDE.md — and the shopkeeper and delivery builds start it at
 * `/?shell=<role>#/<role>`.
 *
 * The query string is what pins the app, not the hash. The hash changes all
 * the time (every role redirect in App.jsx is a `location.replace('#/…')`), but
 * a hash-only replace keeps the path and query, and so does a reload. So the
 * shop APK stays the shop app even if something inside it asks for the
 * storefront.
 *
 * The customer APK passes no shell and keeps today's behaviour exactly: it is
 * the existing `com.vegdrop.app`, and market owners and developers sign in
 * through it.
 */
export const PINNED_SHELLS = ['shopkeeper', 'delivery'];

export function pinnedShell(search = typeof window === 'undefined' ? '' : window.location.search) {
  const shell = new URLSearchParams(search).get('shell');
  return PINNED_SHELLS.includes(shell) ? shell : null;
}

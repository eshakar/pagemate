/**
 * Opens a page with a full browser load. Use it whenever the user logs in or out: it drops
 * cached API responses, and redirects that Next.js prefetched for the previous login state.
 */
export function loadPage(path: '/' | '/login' | '/onboarding'): void {
  window.location.assign(path);
}

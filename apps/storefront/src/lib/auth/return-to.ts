/**
 * Where to go after signing in or registering. Only a path on this site is
 * accepted ("/cart", "/products/x?y"); anything else — another site,
 * "//evil.example", "javascript:" — falls back, so a crafted link can't send
 * a freshly signed-in customer somewhere else.
 */
export function safeReturnPath(raw: string | null | undefined, fallback = '/account'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return fallback;
  }
  return raw;
}

/** Sent to sign in on the way to checkout: they come back to their cart (kept and merged into their account). */
export const CHECKOUT_SIGN_IN_PATH = '/login?redirect=%2Fcart&reason=checkout';

/** Carries the return path (and why they're signing in) between the sign-in and register pages. */
export function authQuery(redirect: string | null, reason: string | null): string {
  const params = new URLSearchParams();
  if (redirect) params.set('redirect', redirect);
  if (reason) params.set('reason', reason);
  const query = params.toString();
  return query ? `?${query}` : '';
}

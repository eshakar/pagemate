import { NextResponse, type NextRequest } from 'next/server';

/** Set by the API (nest-pagemate/src/auth/auth.cookies.ts). */
const REFRESH_COOKIE = 'refresh_token';
const GUEST_PAGES = ['/login', '/register'];

/**
 * Quick redirect based on whether a login cookie exists. It does not prove the login is
 * valid: the API checks that on every request.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(REFRESH_COOKIE);
  const isGuestPage = GUEST_PAGES.includes(request.nextUrl.pathname);

  if (!hasSession && !isGuestPage) return NextResponse.redirect(new URL('/login', request.url));
  if (hasSession && isGuestPage) return NextResponse.redirect(new URL('/', request.url));
  return NextResponse.next();
}

export const config = {
  // Everything except API calls, Next.js internals and files such as favicon.ico.
  matcher: ['/((?!api/|_next/|.*\\.[^/]+$).*)'],
};

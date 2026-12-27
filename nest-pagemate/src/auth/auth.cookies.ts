import type { CookieOptions, Request, Response } from 'express';
import { ACCESS_TOKEN_SECONDS, REFRESH_TOKEN_SECONDS } from './auth.service';

/** The web app's proxy.ts also reads the refresh cookie's name. Keep them the same. */
const ACCESS_COOKIE = 'access_token';
const REFRESH_COOKIE = 'refresh_token';

const options = (): CookieOptions => ({
  httpOnly: true,
  // Other sites cannot make the browser send these cookies with a POST or PATCH (CSRF).
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export function setAccessCookie(res: Response, token: string): void {
  res.cookie(ACCESS_COOKIE, token, { ...options(), maxAge: ACCESS_TOKEN_SECONDS * 1000 });
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, { ...options(), maxAge: REFRESH_TOKEN_SECONDS * 1000 });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, options());
  res.clearCookie(REFRESH_COOKIE, options());
}

export const readAccessCookie = (req: Request) => readCookie(req, ACCESS_COOKIE);
export const readRefreshCookie = (req: Request) => readCookie(req, REFRESH_COOKIE);

function readCookie(req: Request, name: string): string | undefined {
  // cookie-parser turns values that start with "j:" into objects, so check the type.
  const value = (req.cookies as Record<string, unknown> | undefined)?.[name];
  return typeof value === 'string' ? value : undefined;
}

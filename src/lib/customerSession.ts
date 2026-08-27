import crypto from 'crypto';
import { cookies } from 'next/headers';

export const CUSTOMER_SESSION_COOKIE = 'customer_session';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getSecret(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret) {
    throw new Error('CUSTOMER_SESSION_SECRET is not set — customer accounts cannot work without it.');
  }
  return secret;
}

function sign(value: string): string {
  return crypto.createHmac('sha256', getSecret()).update(value).digest('hex');
}

/** Builds a signed "customerId.expiresAt.signature" token string. */
export function createSessionToken(customerId: string): string {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = `${customerId}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

/** Verifies a token and returns the customerId if valid and not expired, else null. */
export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [customerId, expiresAtStr, signature] = parts;
  const payload = `${customerId}.${expiresAtStr}`;
  const expected = sign(payload);
  // Constant-time comparison to avoid timing attacks on the signature check.
  if (expected.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    return null;
  }
  const expiresAt = Number(expiresAtStr);
  if (Number.isNaN(expiresAt) || Date.now() > expiresAt) return null;
  return customerId;
}

/** Reads and verifies the session cookie from a server component / route handler. */
export function getCustomerIdFromCookies(): string | null {
  const token = cookies().get(CUSTOMER_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_DURATION_MS / 1000,
  };
}

import { NextRequest } from 'next/server';
import { verifySessionToken, CUSTOMER_SESSION_COOKIE } from '@/lib/customerSession';

/**
 * Reads and verifies the customer session from a NextRequest (for API routes) — accepts
 * either the browser's session cookie (the website's flow) or an `Authorization: Bearer
 * <token>` header (the mobile app's flow), checking whichever is present. Both carry the
 * exact same signed token format — created once at sign-in (see /api/account/verify-otp)
 * — so this isn't a second auth system, just a second place the one real token can travel
 * in. Every route that already calls this function (bookings, favorites, points, profile,
 * etc.) supports mobile clients automatically, with no per-route changes needed.
 */
export function getCustomerIdFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice('Bearer '.length).trim();
    const fromBearer = verifySessionToken(bearerToken);
    if (fromBearer) return fromBearer;
  }

  const token = req.cookies.get(CUSTOMER_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

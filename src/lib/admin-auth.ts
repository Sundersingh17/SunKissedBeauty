import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

/** Returns the session if logged in, or null. Use in every /api/admin/* route. */
export async function requireAdminSession() {
  return getServerSession(authOptions);
}

/**
 * Returns the session only if the user is an ADMIN (not STAFF), or null otherwise.
 * Use for routes that manage business content/pricing/users — STAFF can view and
 * update bookings, but shouldn't change prices, delete content, or manage accounts.
 */
export async function requireAdminRoleSession() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any)?.role !== 'ADMIN') return null;
  return session;
}

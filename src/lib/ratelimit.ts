import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const hasUpstash = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

if (!hasUpstash) {
  console.warn(
    'Upstash Redis is not configured — rate limiting is disabled. Set UPSTASH_REDIS_REST_URL and ' +
      'UPSTASH_REDIS_REST_TOKEN to enable it before going to production.'
  );
}

const redis = hasUpstash
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

// 5 requests per identifier (e.g. IP address) per minute — generous enough for a real
// customer clicking through checkout, tight enough to blunt basic spam/bot abuse.
const bookingLimiter = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, '1 m'), prefix: 'ratelimit:booking' })
  : null;

const contactLimiter = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(5, '1 m'), prefix: 'ratelimit:contact' })
  : null;

const lookupLimiter = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, '1 m'), prefix: 'ratelimit:lookup' })
  : null;

export async function checkLookupRateLimit(identifier: string) {
  if (!lookupLimiter) return { success: true };
  return lookupLimiter.limit(identifier);
}

export async function checkBookingRateLimit(identifier: string) {
  if (!bookingLimiter) return { success: true }; // rate limiting disabled — never blocks requests
  return bookingLimiter.limit(identifier);
}

export async function checkContactRateLimit(identifier: string) {
  if (!contactLimiter) return { success: true };
  return contactLimiter.limit(identifier);
}

/** Best-effort client IP extraction behind Vercel's proxy. */
export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}

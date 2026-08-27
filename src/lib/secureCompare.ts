import crypto from 'crypto';

/**
 * Constant-time string comparison for secrets (API keys, shared automation secrets, etc).
 * A plain `a !== b` check short-circuits on the first mismatched character, which in
 * principle lets an attacker recover a secret one byte at a time by timing many requests.
 * `crypto.timingSafeEqual` closes that side channel, but only works on equal-length
 * buffers — so unequal lengths are treated as an immediate, harmless mismatch.
 */
export function secureCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

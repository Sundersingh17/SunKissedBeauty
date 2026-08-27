import * as Sentry from '@sentry/nextjs';

let initialized = false;

/**
 * Initializes Sentry on first use (not at module load) so importing this file never has
 * side effects on its own — and does nothing at all if SENTRY_DSN isn't set, matching the
 * same "fails open, doesn't block anything" convention already used for Upstash rate
 * limiting and the Twilio webhook check elsewhere in this app.
 */
function ensureInitialized() {
  if (initialized) return;
  initialized = true;
  if (!process.env.SENTRY_DSN) return;

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

/**
 * Reports an error to Sentry (if configured) and always also logs it to the console, so
 * Render's own logs never lose visibility even when Sentry is set up. Use this in place of
 * a bare `console.error` in any catch block where a failure matters — especially payment
 * and booking-confirmation paths, where a silent failure otherwise goes unnoticed until a
 * customer complains.
 *
 * `context` is attached as Sentry tags (e.g. `{ route: 'razorpay/callback', bookingId }`)
 * so an error shows up in Sentry's dashboard already labeled with what it happened during,
 * rather than as a bare stack trace you have to guess the origin of.
 */
export function reportError(error: unknown, context?: Record<string, string>) {
  ensureInitialized();
  console.error(context ? `[${Object.values(context).join(' ')}]` : '', error);
  if (!process.env.SENTRY_DSN) return;

  Sentry.captureException(error, context ? { tags: context } : undefined);
}

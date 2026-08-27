'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

// This file's name and export shape are a Next.js App Router convention — it's the one
// error boundary that wraps the ENTIRE app, including the root layout itself. Because of
// that, it can't rely on anything the normal layout sets up (fonts, providers, globals.css
// classes) — Next.js requires it to render its own <html>/<body>, entirely standalone. It
// only activates when an error escapes every more specific error.tsx boundary in the app,
// so in practice it should be rare — but "rare" is exactly the kind of thing worth knowing
// about via Sentry rather than only hearing about from a confused customer.
let sentryInitialized = false;
function ensureClientSentryInitialized() {
  if (sentryInitialized) return;
  sentryInitialized = true;
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;

  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    ensureClientSentryInitialized();
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    } else {
      console.error(error);
    }
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#FCF7F1', color: '#2B1D18', fontFamily: 'Georgia, serif' }}>
        <div
          style={{
            minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', textAlign: 'center', padding: 24,
          }}
        >
          <h1 style={{ fontSize: 28, marginBottom: 12 }}>Something went wrong on our end.</h1>
          <p style={{ fontSize: 15, color: '#4A362F', maxWidth: 420, marginBottom: 28, fontFamily: 'system-ui, sans-serif' }}>
            We&apos;ve been notified and are looking into it. If you were in the middle of a
            booking or a payment, please check your email for a confirmation before trying
            again — you may not have been charged twice.
          </p>
          <button
            onClick={() => reset()}
            style={{
              background: '#2B1D18', color: '#FCF7F1', border: 'none', padding: '12px 28px',
              borderRadius: 100, fontSize: 13, fontWeight: 700, letterSpacing: '0.04em',
              textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'system-ui, sans-serif',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}

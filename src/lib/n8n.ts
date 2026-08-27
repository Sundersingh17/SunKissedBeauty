import { reportError } from './reportError';

/**
 * Fires an n8n webhook and never throws — automation should never block
 * or fail the primary request (booking creation, contact form, etc).
 */
export async function triggerN8nWebhook(url: string | undefined, payload: unknown) {
  if (!url) {
    console.warn('n8n webhook URL not configured, skipping automation trigger.');
    return;
  }

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Doesn't fail the booking/contact request itself (see the doc comment above), but
    // it does mean a customer silently didn't get their confirmation email — worth
    // knowing about, not just a line buried in Render's logs.
    reportError(err, { route: 'n8n-webhook' });
  }
}

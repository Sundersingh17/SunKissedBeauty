import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { checkLookupRateLimit } from '@/lib/ratelimit';
import { secureCompare } from '@/lib/secureCompare';

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function twiml(message: string) {
  return new NextResponse(
    `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(message)}</Message></Response>`,
    { headers: { 'Content-Type': 'text/xml' } }
  );
}

/**
 * Verifies a request actually came from Twilio, per Twilio's request-validation algorithm:
 * https://www.twilio.com/docs/usage/security#validating-requests
 * (HMAC-SHA1 of the exact webhook URL + sorted form params, keyed by your Twilio auth
 * token, base64-encoded, compared against the X-Twilio-Signature header.)
 *
 * If TWILIO_AUTH_TOKEN isn't set, this deliberately does NOT block the request — it just
 * warns once per request and lets it through, so adding this check doesn't silently break
 * an already-live WhatsApp bot the moment this code ships. Set TWILIO_AUTH_TOKEN (from
 * your Twilio Console) to actually start enforcing this — same opt-in pattern already used
 * for rate limiting (see src/lib/ratelimit.ts) when Upstash isn't configured.
 */
function isValidTwilioRequest(url: string, params: Record<string, string>, signature: string | null): boolean {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    console.warn(
      'TWILIO_AUTH_TOKEN is not set — skipping WhatsApp webhook signature verification. ' +
        'Set it to confirm incoming requests genuinely come from Twilio.'
    );
    return true;
  }
  if (!signature) return false;

  const sortedKeys = Object.keys(params).sort();
  let data = url;
  for (const key of sortedKeys) {
    data += key + params[key];
  }
  const expected = crypto.createHmac('sha1', authToken).update(Buffer.from(data, 'utf-8')).digest('base64');
  return secureCompare(expected, signature);
}

const MENU = `Hi! Welcome to SunKissed Beauty 💛

Reply with a number:
1️⃣ Book an appointment
2️⃣ Check my booking status
3️⃣ Our services & prices
4️⃣ Talk to a person

Or just type what you need — we'll do our best to help.`;

// This is a structured menu bot, not a conversational AI — it recognizes a small set
// of commands/keywords rather than understanding free-form requests. Full in-chat
// booking (selecting service/date/time entirely via WhatsApp) would need a much larger
// stateful conversation system; this covers the highest-value cases without that scope.
export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const params: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === 'string') params[key] = value;
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || `https://${req.headers.get('host')}`).replace(/\/+$/, '');

  // The signature covers the exact URL Twilio was configured to call — NEXT_PUBLIC_APP_URL
  // takes priority for the same reason it does elsewhere in this app (ngrok/proxy origins
  // can otherwise not match what's actually configured in Twilio's console).
  const fullUrl = `${appUrl}${req.nextUrl.pathname}`;
  const signature = req.headers.get('x-twilio-signature');
  if (!isValidTwilioRequest(fullUrl, params, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }

  // Rate-limit per WhatsApp sender rather than per IP — every message from Twilio arrives
  // from Twilio's own server IPs, not the customer's, so an IP-based limit here would
  // throttle everyone using the bot at once instead of just one abusive sender.
  const from = params.From || 'unknown';
  const rateLimit = await checkLookupRateLimit(`whatsapp:${from}`);
  if (!rateLimit.success) {
    return twiml("You're sending messages a bit fast — please wait a minute and try again.");
  }

  const body = (params.Body || '').trim();
  const lower = body.toLowerCase();

  // "status <bookingId> <email>"
  if (lower.startsWith('status') || lower.startsWith('2')) {
    const parts = body.split(/\s+/).filter(Boolean);
    if (parts.length >= 3) {
      const [, bookingId, email] = parts;
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { service: true, package: true, customer: true },
      });
      if (booking && booking.customer.email.toLowerCase() === email.toLowerCase()) {
        return twiml(
          `Found it! ${booking.service.name}${booking.package ? ` (${booking.package.name})` : ''} on ` +
            `${new Date(booking.bookingDate).toLocaleDateString()} at ${booking.startTime}.\n\n` +
            `Status: ${booking.status}\nPayment: ${booking.paymentStatus}\n\n` +
            `Manage it anytime: ${appUrl}/manage-booking`
        );
      }
      return twiml(`We couldn't find a booking matching that reference and email. Double-check them or visit ${appUrl}/manage-booking directly.`);
    }
    return twiml(`To check a booking, reply with:\nstatus <booking reference> <email>\n\ne.g. status clx1a2b3 you@email.com\n\nOr just visit ${appUrl}/manage-booking`);
  }

  if (lower.startsWith('1') || lower.includes('book')) {
    return twiml(`Great! Book your appointment here — pick your service, date, and time in a couple of taps:\n${appUrl}/booking`);
  }

  if (lower.startsWith('3') || lower.includes('service') || lower.includes('price')) {
    const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { basePrice: 'asc' } });
    const lines = services.map((s: { name: string; basePrice: unknown }) => `• ${s.name} — from ₹${Number(s.basePrice).toFixed(0)}`).join('\n');
    return twiml(`Our services:\n\n${lines}\n\nFull details & packages: ${appUrl}/services`);
  }

  if (lower.startsWith('4') || lower.includes('human') || lower.includes('person') || lower.includes('talk')) {
    return twiml(`No problem — we'll get back to you here as soon as we can! In the meantime, you can also reach us via ${appUrl}/contact`);
  }

  return twiml(MENU);
}

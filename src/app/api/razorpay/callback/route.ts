import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { rewardReferrerIfEligible } from '@/lib/referral';
import { awardPointsForBooking } from '@/lib/loyalty';
import { secureCompare } from '@/lib/secureCompare';
import { reportError } from '@/lib/reportError';

// Razorpay POSTs here as application/x-www-form-urlencoded after payment completes —
// whether the customer stayed in a popup (desktop cards) or was sent to a UPI app /
// bank page and back (mobile). This route is the single source of truth for both
// cases, unlike the old purely-client-side handler which only worked for the first.
export async function POST(req: NextRequest) {
  const bookingId = req.nextUrl.searchParams.get('bookingId');

  // NEXT_PUBLIC_APP_URL takes priority when set — needed while testing through ngrok,
  // since req.nextUrl.origin can resolve to the tunnel's internal localhost address
  // rather than the public URL your browser is actually using.
  const origin = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/+$/, '');

  try {
    const formData = await req.formData();
    const razorpay_payment_id = formData.get('razorpay_payment_id') as string | null;
    const razorpay_order_id = formData.get('razorpay_order_id') as string | null;
    const razorpay_signature = formData.get('razorpay_signature') as string | null;

    if (!bookingId || !razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return NextResponse.redirect(`${origin}/booking/confirmed?bookingId=${bookingId ?? ''}&error=missing_fields`, 303);
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!secureCompare(expectedSignature, razorpay_signature)) {
      return NextResponse.redirect(`${origin}/booking/confirmed?bookingId=${bookingId}&error=verification_failed`, 303);
    }

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      return NextResponse.redirect(`${origin}/booking/confirmed?bookingId=${bookingId}&error=not_found`, 303);
    }

    // Idempotent — the webhook (see /api/razorpay/webhook) may have already recorded
    // this exact payment if it arrived first; that's fine, this just no-ops.
    const existingPayment = await prisma.payment.findUnique({ where: { paymentIntentId: razorpay_payment_id } });
    if (!existingPayment) {
      await prisma.payment.create({
        data: {
          bookingId,
          paymentIntentId: razorpay_payment_id,
          amount: Number(booking.depositAmount),
          currency: 'inr',
          status: 'succeeded',
          provider: 'razorpay',
        },
      });
    }

    const isFullPayment = Number(booking.depositAmount) >= Number(booking.totalAmount) - 0.01;

    await prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED', paymentStatus: isFullPayment ? 'PAID_IN_FULL' : 'DEPOSIT_PAID' },
    });

    await rewardReferrerIfEligible(booking.customerId);
    await awardPointsForBooking(bookingId);

    return NextResponse.redirect(`${origin}/booking/confirmed?bookingId=${bookingId}`, 303);
  } catch (err) {
    // A payment genuinely went through at this point — Razorpay already charged the
    // customer — so a failure here (a DB hiccup, a Prisma error) is exactly the kind of
    // "customer paid but their booking never confirmed" situation that must never fail
    // silently. Reported to Sentry (if configured) and still surfaced to the customer as
    // a redirect rather than a raw crash, so they at least know to contact the studio.
    reportError(err, { route: 'razorpay/callback', bookingId: bookingId ?? 'unknown' });
    return NextResponse.redirect(`${origin}/booking/confirmed?bookingId=${bookingId ?? ''}&error=server_error`, 303);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { rewardReferrerIfEligible } from '@/lib/referral';
import { awardPointsForBooking } from '@/lib/loyalty';
import { reportError } from '@/lib/reportError';

// Razorpay requires the raw request body (before JSON parsing) to verify the webhook signature.
export async function POST(req: NextRequest) {
  const signature = req.headers.get('x-razorpay-signature');
  const rawBody = await req.text();

  if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
    reportError(new Error('RAZORPAY_WEBHOOK_SECRET is not set — rejecting webhook.'), { route: 'razorpay/webhook' });
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  const providedSignature = Buffer.from(signature || '', 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const signatureValid =
    providedSignature.length === expectedBuffer.length &&
    crypto.timingSafeEqual(providedSignature, expectedBuffer);

  if (!signatureValid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody);

    if (event.event === 'payment.captured') {
      const payment = event.payload?.payment?.entity;
      const bookingId = payment?.notes?.bookingId;
      const paymentId = payment?.id;
      const amount = payment?.amount;

      if (bookingId && paymentId) {
        const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

        if (booking) {
          // Idempotent: the callback route (see /api/razorpay/callback) may have already
          // recorded this exact payment if it arrived first — that's fine, this just no-ops.
          const existing = await prisma.payment.findUnique({ where: { paymentIntentId: paymentId } });
          if (!existing) {
            await prisma.payment.create({
              data: {
                bookingId,
                paymentIntentId: paymentId,
                amount: (amount ?? 0) / 100,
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
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    // Same reasoning as the callback route: Razorpay already confirmed the signature is
    // genuine by this point, so a failure past here means a real payment event that this
    // app failed to process — worth knowing about immediately, not just in Render's logs.
    // Returning a 500 also makes Razorpay retry this webhook automatically, so a transient
    // DB hiccup can still resolve itself on the next attempt.
    reportError(err, { route: 'razorpay/webhook' });
    return NextResponse.json({ error: 'Internal error processing webhook' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { razorpay } from '@/lib/razorpay';
import { triggerN8nWebhook } from '@/lib/n8n';
import { secureCompare } from '@/lib/secureCompare';
import { reportError } from '@/lib/reportError';

function generateGiftCardCode(): string {
  return `GIFT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  const origin = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/+$/, '');

  try {
    const formData = await req.formData();
    const razorpay_payment_id = formData.get('razorpay_payment_id') as string | null;
    const razorpay_order_id = formData.get('razorpay_order_id') as string | null;
    const razorpay_signature = formData.get('razorpay_signature') as string | null;

    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return NextResponse.redirect(`${origin}/gift-cards/confirmed?error=missing_fields`, 303);
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!secureCompare(expectedSignature, razorpay_signature)) {
      return NextResponse.redirect(`${origin}/gift-cards/confirmed?error=verification_failed`, 303);
    }

    // Idempotent — if this payment was already processed (e.g. webhook arrived first
    // in a future extension of this route), don't create a duplicate gift card.
    const existing = await prisma.giftCard.findUnique({ where: { paymentIntentId: razorpay_payment_id } });
    if (existing) {
      return NextResponse.redirect(`${origin}/gift-cards/confirmed?code=${existing.code}`, 303);
    }

    const order = await razorpay.orders.fetch(razorpay_order_id);
    const notes = order.notes as Record<string, string>;
    const amount = Number(order.amount) / 100;

    const code = generateGiftCardCode();
    const giftCard = await prisma.giftCard.create({
      data: {
        code,
        initialBalance: amount,
        remainingBalance: amount,
        purchaserName: notes.purchaserName,
        purchaserEmail: notes.purchaserEmail,
        recipientName: notes.recipientName || null,
        recipientEmail: notes.recipientEmail || null,
        message: notes.message || null,
        paymentIntentId: razorpay_payment_id,
      },
    });

    await triggerN8nWebhook(process.env.N8N_GIFT_CARD_PURCHASED_WEBHOOK, {
      code: giftCard.code,
      amount,
      purchaserName: notes.purchaserName,
      purchaserEmail: notes.purchaserEmail,
      recipientName: notes.recipientName || null,
      recipientEmail: notes.recipientEmail || notes.purchaserEmail,
      message: notes.message || null,
    });

    return NextResponse.redirect(`${origin}/gift-cards/confirmed?code=${giftCard.code}`, 303);
  } catch (err) {
    // Same reasoning as the booking payment routes: money already changed hands by this
    // point, so a failure here means someone paid for a gift card that was never actually
    // created — worth surfacing immediately rather than only discovering it when the
    // purchaser or recipient asks where their gift card is.
    reportError(err, { route: 'gift-cards/callback' });
    return NextResponse.redirect(`${origin}/gift-cards/confirmed?error=server_error`, 303);
  }
}

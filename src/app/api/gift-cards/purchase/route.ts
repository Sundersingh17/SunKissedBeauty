import { NextRequest, NextResponse } from 'next/server';
import { razorpay } from '@/lib/razorpay';
import { giftCardPurchaseSchema } from '@/types/schemas';
import { checkBookingRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkBookingRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = giftCardPurchaseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const { amount, purchaserName, purchaserEmail, recipientName, recipientEmail, message } = parsed.data;

  const order = await razorpay.orders.create({
    amount: Math.round(amount * 100),
    currency: 'INR',
    receipt: `giftcard-${Date.now()}`,
    notes: {
      type: 'gift_card',
      purchaserName,
      purchaserEmail,
      recipientName: recipientName || '',
      recipientEmail: recipientEmail || '',
      message: message || '',
    },
  });

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    keyId: process.env.RAZORPAY_KEY_ID,
    purchaserName,
    purchaserEmail,
  });
}

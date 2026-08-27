import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { bookingLookupSchema } from '@/types/schemas';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = bookingLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid booking reference and email.' }, { status: 400 });
  }

  const { bookingId, email } = parsed.data;

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true, package: true, customer: true },
  });

  // Deliberately vague error — don't reveal whether the booking ID exists but the
  // email didn't match, vs. the booking ID simply not existing at all.
  if (!booking || booking.customer.email.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: 'No booking found with that reference and email.' }, { status: 404 });
  }

  return NextResponse.json({
    booking: {
      id: booking.id,
      service: booking.service.name,
      package: booking.package?.name ?? null,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      depositAmount: booking.depositAmount,
      referralCode: booking.customer.referralCode,
    },
  });
}

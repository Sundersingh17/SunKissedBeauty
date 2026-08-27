import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { bookingLookupSchema } from '@/types/schemas';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';
import { triggerN8nWebhook } from '@/lib/n8n';

function parseTimeLabel(label: string) {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';
  if (hour === 12) hour = isPM ? 12 : 0;
  else if (isPM) hour += 12;
  return { hour, minute };
}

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

  if (!booking || booking.customer.email.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: 'No booking found with that reference and email.' }, { status: 404 });
  }

  if (booking.status === 'CANCELLED') {
    return NextResponse.json({ error: 'This booking is already cancelled.' }, { status: 409 });
  }
  if (booking.status === 'COMPLETED') {
    return NextResponse.json({ error: 'This appointment has already taken place and cannot be cancelled.' }, { status: 409 });
  }

  // 48-hour refund-eligibility rule — matches /refund-policy. This only determines what
  // message the customer sees; the actual refund still has to be issued manually by the
  // studio via the Razorpay dashboard (see the admin alert this fires below).
  const time = parseTimeLabel(booking.startTime);
  const apptDate = new Date(booking.bookingDate);
  if (time) apptDate.setHours(time.hour, time.minute, 0, 0);
  const hoursUntilAppointment = (apptDate.getTime() - Date.now()) / (1000 * 60 * 60);
  const refundEligible = hoursUntilAppointment >= 48 && booking.paymentStatus !== 'UNPAID';

  await prisma.booking.update({
    where: { id: booking.id },
    data: { status: 'CANCELLED' },
  });

  await triggerN8nWebhook(process.env.N8N_BOOKING_CANCELLED_WEBHOOK, {
    bookingId: booking.id,
    customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
    customerEmail: booking.customer.email,
    service: booking.service.name,
    package: booking.package?.name ?? null,
    bookingDate: booking.bookingDate,
    startTime: booking.startTime,
    depositAmount: booking.depositAmount,
    paymentStatus: booking.paymentStatus,
    refundEligible,
  });

  return NextResponse.json({ ok: true, refundEligible });
}

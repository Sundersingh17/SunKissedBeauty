import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { rescheduleBookingSchema } from '@/types/schemas';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';
import { triggerN8nWebhook } from '@/lib/n8n';
import { isSlotInPast } from '@/lib/time';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = rescheduleBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please choose a valid date and time.' }, { status: 400 });
  }
  const { bookingId, email, newDate, newTime } = parsed.data;

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true, service: true, package: true },
  });

  if (!booking || booking.customer.email.toLowerCase() !== email.toLowerCase()) {
    return NextResponse.json({ error: 'No booking found with that reference and email.' }, { status: 404 });
  }
  if (booking.status === 'CANCELLED') {
    return NextResponse.json({ error: 'This booking is cancelled and cannot be rescheduled.' }, { status: 409 });
  }
  if (booking.status === 'COMPLETED') {
    return NextResponse.json({ error: 'This appointment has already taken place.' }, { status: 409 });
  }

  const parsedDate = new Date(newDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate < today) {
    return NextResponse.json({ error: 'Please choose a valid, upcoming date.' }, { status: 400 });
  }
  if (isSlotInPast(parsedDate, newTime)) {
    return NextResponse.json({ error: 'That time has already passed today. Please choose an upcoming time.' }, { status: 400 });
  }

  // Same slot-conflict rule as new bookings — the studio can only run one appointment
  // at a time, and this booking's own current slot doesn't count against itself.
  const conflict = await prisma.booking.findFirst({
    where: {
      id: { not: booking.id },
      bookingDate: parsedDate,
      startTime: newTime,
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
  });
  if (conflict) {
    return NextResponse.json({ error: 'That time slot is already taken. Please pick a different time.' }, { status: 409 });
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      bookingDate: parsedDate,
      startTime: newTime,
      reminderSentAt: null, // allow a fresh reminder to fire for the new time
    },
  });

  await triggerN8nWebhook(process.env.N8N_BOOKING_CREATED_WEBHOOK, {
    bookingId: updated.id,
    customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
    customerEmail: booking.customer.email,
    service: booking.service.name,
    package: booking.package?.name ?? null,
    bookingDate: updated.bookingDate,
    startTime: updated.startTime,
    totalAmount: updated.totalAmount,
    depositAmount: updated.depositAmount,
    rescheduled: true,
  });

  return NextResponse.json({
    ok: true,
    booking: { bookingDate: updated.bookingDate, startTime: updated.startTime },
  });
}

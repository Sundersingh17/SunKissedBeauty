import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { isSlotInPast } from '@/lib/time';
import { triggerN8nWebhook } from '@/lib/n8n';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json();
  const newDate = body.newDate as string;
  const newTime = body.newTime as string;
  if (!newDate || !newTime) {
    return NextResponse.json({ error: 'Please choose a date and time.' }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: { customer: true, service: true, package: true },
  });

  if (!booking || booking.customerId !== customerId) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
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

  const conflict = await prisma.booking.findFirst({
    where: { id: { not: booking.id }, bookingDate: parsedDate, startTime: newTime, status: { in: ['PENDING', 'CONFIRMED'] } },
  });
  if (conflict) {
    return NextResponse.json({ error: 'That time slot is already taken. Please pick a different time.' }, { status: 409 });
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { bookingDate: parsedDate, startTime: newTime, reminderSentAt: null },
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

  return NextResponse.json({ ok: true, booking: { bookingDate: updated.bookingDate, startTime: updated.startTime } });
}

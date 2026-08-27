import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { combineDateAndTime } from '@/lib/time';
import { triggerN8nWebhook } from '@/lib/n8n';

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const customerId = getCustomerIdFromRequest(_req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: { service: true, package: true, customer: true },
  });

  if (!booking || booking.customerId !== customerId) {
    return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  }
  if (booking.status === 'CANCELLED') {
    return NextResponse.json({ error: 'This booking is already cancelled.' }, { status: 409 });
  }
  if (booking.status === 'COMPLETED') {
    return NextResponse.json({ error: 'This appointment has already taken place.' }, { status: 409 });
  }

  const apptDate = combineDateAndTime(booking.bookingDate, booking.startTime) ?? booking.bookingDate;
  const hoursUntilAppointment = (apptDate.getTime() - Date.now()) / (1000 * 60 * 60);
  const refundEligible = hoursUntilAppointment >= 48 && booking.paymentStatus !== 'UNPAID';

  await prisma.booking.update({ where: { id: booking.id }, data: { status: 'CANCELLED' } });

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

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { combineDateAndTime } from '@/lib/time';

type BookingWithRelations = Awaited<ReturnType<typeof prisma.booking.findMany<{
  where: { customerId: string };
  include: { service: true; package: true; payments: true };
}>>>[number];

export async function GET(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const bookings = await prisma.booking.findMany({
    where: { customerId },
    include: { service: true, package: true, payments: true },
    orderBy: { bookingDate: 'desc' },
  });

  const now = new Date();
  const upcoming: BookingWithRelations[] = [];
  const history: BookingWithRelations[] = [];

  for (const b of bookings as BookingWithRelations[]) {
    const apptTime = combineDateAndTime(b.bookingDate, b.startTime) ?? b.bookingDate;
    const isUpcoming = b.status !== 'CANCELLED' && b.status !== 'COMPLETED' && apptTime >= now;
    (isUpcoming ? upcoming : history).push(b);
  }

  const format = (list: BookingWithRelations[]) =>
    list.map((b: BookingWithRelations) => ({
      id: b.id,
      service: b.service.name,
      package: b.package?.name ?? null,
      bookingDate: b.bookingDate,
      startTime: b.startTime,
      status: b.status,
      paymentStatus: b.paymentStatus,
      totalAmount: b.totalAmount,
      depositAmount: b.depositAmount,
      reviewSubmitted: Boolean(b.reviewSubmittedAt),
      payments: b.payments.map((p: BookingWithRelations['payments'][number]) => ({ amount: p.amount, currency: p.currency, createdAt: p.createdAt, provider: p.provider })),
    }));

  return NextResponse.json({ upcoming: format(upcoming), history: format(history) });
}

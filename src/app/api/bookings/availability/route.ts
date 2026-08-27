import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get('date');
  if (!date) {
    return NextResponse.json({ error: 'Missing date' }, { status: 400 });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
  }

  const bookings = await prisma.booking.findMany({
    where: {
      bookingDate: parsedDate,
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
    select: { startTime: true },
  });

  return NextResponse.json({ takenSlots: bookings.map((b: { startTime: string }) => b.startTime) });
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { secureCompare } from '@/lib/secureCompare';
import { combineDateAndTime } from '@/lib/time';

type ReviewCandidate = Awaited<ReturnType<typeof prisma.booking.findMany<{
  where: { status: { in: ['CONFIRMED', 'COMPLETED'] }; reviewRequestedAt: null; reviewSubmittedAt: null };
  include: { customer: true; service: true; package: true };
}>>>[number];

// Polled by n8n on the same schedule as /api/automation/reminders. Finds bookings whose
// appointment happened at least 24 hours ago and haven't been asked for a review yet —
// deliberately keyed off elapsed time rather than the booking's status ever having been
// manually flipped to COMPLETED by an admin, since that's an optional, easy-to-forget
// step and shouldn't be a precondition for the customer actually getting asked.
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-automation-secret');
  if (!process.env.N8N_AUTOMATION_SECRET || !secret || !secureCompare(secret, process.env.N8N_AUTOMATION_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const candidates = await prisma.booking.findMany({
    where: { status: { in: ['CONFIRMED', 'COMPLETED'] }, reviewRequestedAt: null, reviewSubmittedAt: null },
    include: { customer: true, service: true, package: true },
  });

  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const due = candidates.filter((b: ReviewCandidate) => {
    const apptTime = combineDateAndTime(b.bookingDate, b.startTime);
    return apptTime !== null && apptTime <= oneDayAgo;
  });

  await prisma.booking.updateMany({
    where: { id: { in: due.map((b: ReviewCandidate) => b.id) } },
    data: { reviewRequestedAt: now },
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/+$/, '');

  const reviewRequests = due.map((b: ReviewCandidate) => ({
    bookingId: b.id,
    customerName: `${b.customer.firstName} ${b.customer.lastName}`,
    customerEmail: b.customer.email,
    service: b.service.name,
    package: b.package?.name ?? null,
    bookingDate: b.bookingDate,
    reviewLink: `${appUrl}/review/${b.id}`,
  }));

  return NextResponse.json({ reviewRequests });
}

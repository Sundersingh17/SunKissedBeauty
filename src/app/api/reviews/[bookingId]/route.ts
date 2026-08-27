import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { combineDateAndTime } from '@/lib/time';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';
import { reportError } from '@/lib/reportError';

type Eligibility = 'ok' | 'not_found' | 'not_yet' | 'cancelled' | 'already_reviewed';

async function getEligibility(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true, service: true, package: true },
  });

  if (!booking) return { status: 'not_found' as Eligibility, booking: null };
  if (booking.status === 'CANCELLED') return { status: 'cancelled' as Eligibility, booking };
  if (booking.reviewSubmittedAt) return { status: 'already_reviewed' as Eligibility, booking };

  // Allow submitting as soon as the appointment itself has actually happened — the
  // automated email waits a full day (see /api/automation/review-requests), but a
  // customer who already has this link shouldn't be blocked from using it right away.
  const apptTime = combineDateAndTime(booking.bookingDate, booking.startTime);
  if (!apptTime || apptTime > new Date()) return { status: 'not_yet' as Eligibility, booking };

  return { status: 'ok' as Eligibility, booking };
}

// GET — fetches just enough to render the review page: eligibility state, the service
// name/date for context, and the customer's name to prefill the form.
export async function GET(_req: NextRequest, { params }: { params: { bookingId: string } }) {
  const { status, booking } = await getEligibility(params.bookingId);

  if (!booking) {
    return NextResponse.json({ status });
  }

  return NextResponse.json({
    status,
    service: booking.service.name,
    package: booking.package?.name ?? null,
    bookingDate: booking.bookingDate,
    customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
  });
}

const submitReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  quote: z.string().trim().min(10, 'Please write a little more — a sentence or two is plenty.').max(1000),
  customerName: z.string().trim().min(1).max(100),
});

export async function POST(req: NextRequest, { params }: { params: { bookingId: string } }) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = submitReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0]?.message || 'Invalid input' }, { status: 400 });
  }

  const { status, booking } = await getEligibility(params.bookingId);
  if (status !== 'ok' || !booking) {
    const messages: Record<Eligibility, string> = {
      ok: '',
      not_found: 'We couldn\u2019t find that booking.',
      not_yet: 'This review link opens up once your appointment date has passed.',
      cancelled: 'This booking was cancelled, so there\u2019s nothing to review.',
      already_reviewed: 'Looks like you\u2019ve already left a review for this appointment — thank you!',
    };
    return NextResponse.json({ error: messages[status] }, { status: 409 });
  }

  try {
    await prisma.$transaction([
      prisma.testimonial.create({
        data: {
          bookingId: booking.id,
          customerName: parsed.data.customerName,
          quote: parsed.data.quote,
          rating: parsed.data.rating,
          approved: false, // reviewed and approved via the existing admin testimonials panel
        },
      }),
      prisma.booking.update({
        where: { id: booking.id },
        data: { reviewSubmittedAt: new Date() },
      }),
    ]);
  } catch (err) {
    reportError(err, { route: 'reviews', bookingId: booking.id });
    return NextResponse.json({ error: 'Something went wrong submitting your review. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

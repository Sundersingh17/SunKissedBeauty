import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createBookingSchema } from '@/types/schemas';
import { triggerN8nWebhook } from '@/lib/n8n';
import { checkBookingRateLimit, getClientIp } from '@/lib/ratelimit';
import { checkPromoCode, applyDiscount } from '@/lib/promo';
import { checkGiftCard } from '@/lib/giftcard';
import { rewardReferrerIfEligible } from '@/lib/referral';
import { awardPointsForBooking } from '@/lib/loyalty';
import { isSlotInPast } from '@/lib/time';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { reportError } from '@/lib/reportError';

// POST /api/bookings — requires a signed-in customer (see /account/login). The booking
// flow's frontend gates this behind a sign-in/sign-up prompt at checkout, but that's only
// a UX nicety — this check is the real enforcement, since the endpoint itself is reachable
// directly regardless of what the browser UI does.
export async function POST(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) {
    return NextResponse.json({ error: 'Please sign in or sign up to book this appointment.' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateLimit = await checkBookingRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many booking attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = createBookingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  // referralCode is accepted for backward compatibility with older clients but is no longer
  // used here — referral attribution now happens once, at sign-up (see /api/account/signup),
  // rather than being re-checked on every booking.
  const { serviceId, packageId, bookingDate, startTime, notes, promoCode, giftCardCode, paymentOption, customer } = parsed.data;

  const parsedDate = new Date(bookingDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate < today) {
    return NextResponse.json({ error: 'Please choose a valid, upcoming date.' }, { status: 400 });
  }
  if (isSlotInPast(parsedDate, startTime)) {
    return NextResponse.json({ error: 'That time has already passed today. Please choose an upcoming time.' }, { status: 400 });
  }

  try {
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || !service.isActive) {
      return NextResponse.json({ error: 'Selected service is not available.' }, { status: 404 });
    }

    let pkg = null;
    if (packageId) {
      pkg = await prisma.package.findUnique({ where: { id: packageId } });
      if (!pkg || !pkg.isActive) {
        return NextResponse.json({ error: 'Selected package is not available.' }, { status: 404 });
      }
    }

    // Prevent double-booking the same slot: reject if another active booking already
    // holds this exact date + time (studio can only run one appointment at a time).
    const conflict = await prisma.booking.findFirst({
      where: {
        bookingDate: parsedDate,
        startTime,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });
    if (conflict) {
      return NextResponse.json({ error: 'That time slot was just taken. Please pick a different time.' }, { status: 409 });
    }

    const rawTotal = pkg ? Number(pkg.price) : Number(service.basePrice);

    let totalAmount = rawTotal;
    let discountAmount: number | null = null;
    let appliedPromoCode: string | null = null;

    if (promoCode) {
      const promoResult = await checkPromoCode(promoCode);
      if (!promoResult.valid) {
        return NextResponse.json({ error: promoResult.reason }, { status: 400 });
      }
      totalAmount = applyDiscount(rawTotal, promoResult.promo);
      discountAmount = Math.round((rawTotal - totalAmount) * 100) / 100;
      appliedPromoCode = promoResult.promo.code;
    }

    // "depositAmount" here means "what's due right now via payment" — for a full payment
    // it's simply the whole total, reusing the same field rather than adding a new one.
    let depositAmount =
      paymentOption === 'FULL' ? totalAmount : Math.round(totalAmount * 0.3 * 100) / 100;

    // Gift card reduces what's actually owed via payment (depositAmount), not the
    // service's real value (totalAmount) — so revenue/reporting stays accurate.
    let appliedGiftCardCode: string | null = null;
    let giftCardAmountUsed: number | null = null;
    if (giftCardCode) {
      const giftResult = await checkGiftCard(giftCardCode);
      if (!giftResult.valid) {
        return NextResponse.json({ error: giftResult.reason }, { status: 400 });
      }
      const useAmount = Math.min(giftResult.giftCard.remainingBalance, depositAmount);
      depositAmount = Math.round((depositAmount - useAmount) * 100) / 100;
      appliedGiftCardCode = giftResult.giftCard.code;
      giftCardAmountUsed = useAmount;
    }

    // The customer record is the signed-in account (see the auth check above) — never the
    // free-text email/name typed into the Details step, which could otherwise be used to
    // attach a booking to someone else's account. We do still let the signed-in customer
    // update their name/phone from that step, since those are legitimately editable.
    const existingCustomer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!existingCustomer) {
      return NextResponse.json({ error: 'Your session has expired. Please sign in again.' }, { status: 401 });
    }

    const customerRecord = await prisma.customer.update({
      where: { id: existingCustomer.id },
      data: { firstName: customer.firstName, lastName: customer.lastName, phone: customer.phone },
    });

    let booking;
    try {
      booking = await prisma.booking.create({
        data: {
          customerId: customerRecord.id,
          serviceId: service.id,
          packageId: pkg?.id ?? null,
          bookingDate: parsedDate,
          startTime,
          notes,
          totalAmount,
          depositAmount,
          promoCode: appliedPromoCode,
          discountAmount,
          giftCardCode: appliedGiftCardCode,
          giftCardAmountUsed,
          status: depositAmount <= 0 ? 'CONFIRMED' : 'PENDING',
          paymentStatus: depositAmount <= 0 ? (paymentOption === 'FULL' ? 'PAID_IN_FULL' : 'DEPOSIT_PAID') : 'UNPAID',
        },
        include: { service: true, package: true, customer: true },
      });
    } catch (err: any) {
      // Race condition: two requests passed the conflict check at nearly the same moment.
      // The unique constraint (see schema) catches what the check above might miss. This
      // is expected, occasional behavior under real traffic, not a bug — so it's handled
      // here rather than falling through to the outer catch's Sentry report.
      if (err?.code === 'P2002') {
        return NextResponse.json({ error: 'That time slot was just taken. Please pick a different time.' }, { status: 409 });
      }
      throw err;
    }

    if (appliedPromoCode) {
      // Best-effort increment — a small race window under heavy simultaneous use of the
      // same maxUses-limited code could very slightly oversell it, which is an acceptable
      // tradeoff over adding raw-SQL atomic comparisons for what's a low-stakes counter.
      await prisma.promoCode.update({
        where: { code: appliedPromoCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    if (appliedGiftCardCode && giftCardAmountUsed) {
      await prisma.giftCard.update({
        where: { code: appliedGiftCardCode },
        data: { remainingBalance: { decrement: giftCardAmountUsed } },
      });
    }

    // A gift card fully covering the deposit confirms the booking immediately, with no
    // Razorpay step at all — handle the referral reward here too, same as the payment
    // callback/webhook paths do for the normal paid case.
    if (booking.status === 'CONFIRMED') {
      await rewardReferrerIfEligible(customerRecord.id);
      await awardPointsForBooking(booking.id);
    }

    // fire-and-forget automation: n8n sends confirmation email + notifies admin
    await triggerN8nWebhook(process.env.N8N_BOOKING_CREATED_WEBHOOK, {
      bookingId: booking.id,
      customerName: `${customerRecord.firstName} ${customerRecord.lastName}`,
      customerEmail: customerRecord.email,
      service: service.name,
      package: pkg?.name ?? null,
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      totalAmount,
      depositAmount,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    // Anything unexpected past validation (DB connectivity, a Prisma error, etc.) —
    // reported so a spike in failed bookings shows up immediately instead of only being
    // noticed via a drop in revenue or a customer asking why their booking didn't go through.
    reportError(err, { route: 'bookings', customerId });
    return NextResponse.json({ error: 'Something went wrong creating your booking. Please try again.' }, { status: 500 });
  }
}

// GET /api/bookings — admin only, powers the dashboard table
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    include: { customer: true, service: true, package: true },
    orderBy: { bookingDate: 'asc' },
  });

  return NextResponse.json({ bookings });
}

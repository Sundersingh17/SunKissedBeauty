import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { razorpay } from '@/lib/razorpay';
import { checkBookingRateLimit, getClientIp } from '@/lib/ratelimit';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';

export async function POST(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) {
    return NextResponse.json({ error: 'Please sign in to pay for this booking.' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateLimit = await checkBookingRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const { bookingId } = await req.json();
  if (!bookingId || typeof bookingId !== 'string') {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true, package: true, customer: true },
  });

  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }
  // Without this, anyone who learned a bookingId (e.g. from a shared confirmation link)
  // could hit this route and get back another customer's name, email, and phone number.
  if (booking.customerId !== customerId) {
    return NextResponse.json({ error: 'This booking does not belong to your account.' }, { status: 403 });
  }

  if (booking.paymentStatus !== 'UNPAID') {
    return NextResponse.json({ error: 'This booking has already been paid.' }, { status: 409 });
  }

  const order = await razorpay.orders.create({
    amount: Math.round(Number(booking.depositAmount) * 100),
    currency: 'INR',
    receipt: booking.id,
    notes: { bookingId: booking.id },
  });

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    keyId: process.env.RAZORPAY_KEY_ID,
    customer: {
      name: `${booking.customer.firstName} ${booking.customer.lastName}`,
      email: booking.customer.email,
      phone: booking.customer.phone,
    },
  });
}

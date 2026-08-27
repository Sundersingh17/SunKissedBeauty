import { prisma } from '@/lib/prisma';

/** 1 point earned per ₹100 of a booking's total service value. */
export const POINTS_EARN_RATE = 100;
/** 100 points redeem for ₹50 off — i.e. 2 points per ₹1. */
export const POINTS_REDEEM_RATIO = 2;
export const MIN_REDEEMABLE_POINTS = 100;

/** Awards points for a newly-confirmed booking, once. Safe to call from multiple
 * payment-confirmation paths (callback, webhook, immediate gift-card confirm) — the
 * booking's own pointsAwarded flag makes repeat calls a no-op. */
export async function awardPointsForBooking(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.pointsAwarded) return;

  const points = Math.floor(Number(booking.totalAmount) / POINTS_EARN_RATE);
  if (points <= 0) {
    await prisma.booking.update({ where: { id: bookingId }, data: { pointsAwarded: true } });
    return;
  }

  await prisma.$transaction([
    prisma.customer.update({ where: { id: booking.customerId }, data: { loyaltyPoints: { increment: points } } }),
    prisma.booking.update({ where: { id: bookingId }, data: { pointsAwarded: true } }),
  ]);
}

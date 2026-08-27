import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { generateReferralCode } from '@/lib/referral';
import { MIN_REDEEMABLE_POINTS, POINTS_REDEEM_RATIO } from '@/lib/loyalty';

export async function POST(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json();
  const pointsToRedeem = Math.floor(Number(body.points) || 0);

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  if (pointsToRedeem < MIN_REDEEMABLE_POINTS) {
    return NextResponse.json({ error: `You need at least ${MIN_REDEEMABLE_POINTS} points to redeem.` }, { status: 400 });
  }
  if (pointsToRedeem > customer.loyaltyPoints) {
    return NextResponse.json({ error: 'You don\u2019t have that many points.' }, { status: 400 });
  }

  const discountValue = Math.round((pointsToRedeem / POINTS_REDEEM_RATIO) * 100) / 100;
  const code = `PTS-${generateReferralCode()}`;

  await prisma.$transaction([
    prisma.customer.update({ where: { id: customerId }, data: { loyaltyPoints: { decrement: pointsToRedeem } } }),
    prisma.promoCode.create({
      data: { code, type: 'FIXED', value: discountValue, maxUses: 1, isActive: true },
    }),
  ]);

  return NextResponse.json({ code, discountValue, remainingPoints: customer.loyaltyPoints - pointsToRedeem });
}

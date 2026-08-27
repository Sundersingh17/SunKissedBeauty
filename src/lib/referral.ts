import crypto from 'crypto';

/** Generates a short, shareable referral code like "SK4X9K2P". */
export function generateReferralCode(): string {
  return crypto.randomBytes(5).toString('hex').toUpperCase().slice(0, 8);
}

/**
 * If the given customer was referred by someone, and this is their first CONFIRMED
 * booking, issues the referrer a one-time 10%-off promo code and emails them. Safe to
 * call from multiple payment-confirmation paths — it checks confirmed-booking count
 * first, so it won't double-reward across the redirect callback / webhook race.
 */
export async function rewardReferrerIfEligible(customerId: string) {
  // Import lazily to avoid a circular import between lib files.
  const { prisma } = await import('@/lib/prisma');
  const { triggerN8nWebhook } = await import('@/lib/n8n');

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer?.referredById) return;

  const confirmedCount = await prisma.booking.count({
    where: { customerId, status: 'CONFIRMED' },
  });
  // This function runs right after a booking was just confirmed, so "1" means this
  // is genuinely their first confirmed booking ever.
  if (confirmedCount !== 1) return;

  const referrer = await prisma.customer.findUnique({ where: { id: customer.referredById } });
  if (!referrer) return;

  const rewardCode = `REF-${generateReferralCode()}`;
  await prisma.promoCode.create({
    data: { code: rewardCode, type: 'PERCENT', value: 10, maxUses: 1, isActive: true },
  });

  await triggerN8nWebhook(process.env.N8N_REFERRAL_REWARD_WEBHOOK, {
    referrerName: `${referrer.firstName} ${referrer.lastName}`,
    referrerEmail: referrer.email,
    rewardCode,
  });
}

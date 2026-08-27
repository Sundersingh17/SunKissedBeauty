import { prisma } from '@/lib/prisma';

export type GiftCardCheckResult =
  | { valid: true; giftCard: { id: string; code: string; remainingBalance: number } }
  | { valid: false; reason: string };

export async function checkGiftCard(rawCode: string): Promise<GiftCardCheckResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false, reason: 'Please enter a gift card code.' };

  const giftCard = await prisma.giftCard.findUnique({ where: { code } });
  if (!giftCard) return { valid: false, reason: 'That gift card code was not found.' };
  if (!giftCard.isActive) return { valid: false, reason: 'That gift card is no longer active.' };
  if (Number(giftCard.remainingBalance) <= 0) return { valid: false, reason: 'That gift card has no remaining balance.' };

  return {
    valid: true,
    giftCard: { id: giftCard.id, code: giftCard.code, remainingBalance: Number(giftCard.remainingBalance) },
  };
}

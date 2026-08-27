import { prisma } from '@/lib/prisma';

export type PromoCheckResult =
  | { valid: true; promo: { id: string; code: string; type: 'PERCENT' | 'FIXED'; value: number } }
  | { valid: false; reason: string };

/** Looks up a code and checks it's currently usable — does NOT increment usedCount. */
export async function checkPromoCode(rawCode: string): Promise<PromoCheckResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false, reason: 'Please enter a code.' };

  const promo = await prisma.promoCode.findUnique({ where: { code } });
  if (!promo) return { valid: false, reason: 'That code was not found.' };
  if (!promo.isActive) return { valid: false, reason: 'That code is no longer active.' };
  if (promo.expiresAt && promo.expiresAt < new Date()) return { valid: false, reason: 'That code has expired.' };
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { valid: false, reason: 'That code has reached its usage limit.' };

  return {
    valid: true,
    promo: { id: promo.id, code: promo.code, type: promo.type, value: Number(promo.value) },
  };
}

/** Applies a promo's discount to a total, floored at 0. */
export function applyDiscount(total: number, promo: { type: 'PERCENT' | 'FIXED'; value: number }): number {
  const discount = promo.type === 'PERCENT' ? total * (promo.value / 100) : promo.value;
  return Math.max(0, Math.round((total - discount) * 100) / 100);
}

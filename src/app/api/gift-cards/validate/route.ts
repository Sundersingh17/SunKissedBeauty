import { NextRequest, NextResponse } from 'next/server';
import { validateGiftCardSchema } from '@/types/schemas';
import { checkGiftCard } from '@/lib/giftcard';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = validateGiftCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, error: 'Please enter a code.' }, { status: 200 });
  }

  const result = await checkGiftCard(parsed.data.code);
  if (!result.valid) {
    return NextResponse.json({ valid: false, error: result.reason }, { status: 200 });
  }

  return NextResponse.json({ valid: true, remainingBalance: result.giftCard.remainingBalance });
}

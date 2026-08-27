import { NextRequest, NextResponse } from 'next/server';
import { validatePromoSchema } from '@/types/schemas';
import { checkPromoCode } from '@/lib/promo';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = validatePromoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a code.' }, { status: 400 });
  }

  const result = await checkPromoCode(parsed.data.code);
  if (!result.valid) {
    return NextResponse.json({ valid: false, error: result.reason }, { status: 200 });
  }

  return NextResponse.json({ valid: true, type: result.promo.type, value: result.promo.value });
}

import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSessionToken, CUSTOMER_SESSION_COOKIE, sessionCookieOptions } from '@/lib/customerSession';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const email = (body.email || '').trim().toLowerCase();
  const code = (body.code || '').trim();
  if (!email || !code) {
    return NextResponse.json({ error: 'Please enter the code sent to your email.' }, { status: 400 });
  }

  const otp = await prisma.loginOtp.findFirst({
    where: { email, consumed: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    return NextResponse.json({ error: 'That code has expired. Please request a new one.' }, { status: 400 });
  }

  const matches = await bcrypt.compare(code, otp.codeHash);
  if (!matches) {
    return NextResponse.json({ error: 'Incorrect code. Please try again.' }, { status: 400 });
  }

  await prisma.loginOtp.update({ where: { id: otp.id }, data: { consumed: true } });

  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer) {
    return NextResponse.json({ error: 'No account found for that email.' }, { status: 404 });
  }

  const token = createSessionToken(customer.id);
  const res = NextResponse.json({
    ok: true,
    // The cookie above is what the website actually uses. This raw token is for the
    // mobile app: React Native's fetch doesn't persist Set-Cookie the way a browser
    // does, so the app instead stores this value itself (Expo SecureStore) and sends it
    // back as `Authorization: Bearer <token>` on every request — see getCustomerIdFromRequest,
    // which already accepts either form. The website ignores this field entirely.
    token,
  });
  res.cookies.set(CUSTOMER_SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}

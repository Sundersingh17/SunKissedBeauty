import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { triggerN8nWebhook } from '@/lib/n8n';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const email = (body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { email } });

  // Always respond the same way regardless of whether the account exists, so this
  // endpoint can't be used to check which emails have booked with the studio.
  if (customer) {
    const code = crypto.randomInt(100000, 999999).toString();
    const codeHash = await bcrypt.hash(code, 10);
    await prisma.loginOtp.create({
      data: { email, codeHash, expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    });

    await triggerN8nWebhook(process.env.N8N_ACCOUNT_OTP_WEBHOOK, {
      email,
      customerName: customer.firstName,
      code,
    });
  }

  return NextResponse.json({ ok: true, message: 'If that email has an account, a code has been sent.' });
}

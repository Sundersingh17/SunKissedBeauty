import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { triggerN8nWebhook } from '@/lib/n8n';
import { checkLookupRateLimit, getClientIp } from '@/lib/ratelimit';
import { generateReferralCode } from '@/lib/referral';

// POST /api/account/signup — creates a new customer account (no password; same OTP-based
// login as /api/account/request-otp + /api/account/verify-otp) and emails a code to verify
// it. This is the "sign up" half of the account gate the booking flow shows at checkout —
// "sign in" for existing customers is request-otp, this is for people who don't have an
// account yet.
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkLookupRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const email = (body.email || '').trim().toLowerCase();
  const firstName = (body.firstName || '').trim();
  const lastName = (body.lastName || '').trim();
  const phone = (body.phone || '').trim() || null;
  const referralCode = (body.referralCode || '').trim().toUpperCase() || undefined;

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  }
  if (!firstName || !lastName) {
    return NextResponse.json({ error: 'Please enter your first and last name.' }, { status: 400 });
  }

  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing) {
    // Unlike request-otp, signup intentionally doesn't hide whether an account exists —
    // the user just told us they want to create one, so pointing them at "sign in instead"
    // is the helpful response, not a privacy leak.
    return NextResponse.json({ error: 'An account already exists for that email — please sign in instead.' }, { status: 409 });
  }

  let referredById: string | null = null;
  if (referralCode) {
    const referrer = await prisma.customer.findUnique({ where: { referralCode } });
    if (referrer && referrer.email !== email) {
      referredById = referrer.id;
    }
  }

  let customer;
  try {
    customer = await prisma.customer.create({
      data: { firstName, lastName, email, phone, referralCode: generateReferralCode(), referredById },
    });
  } catch (err: any) {
    // Race condition: two near-simultaneous signup submissions for the same email.
    if (err?.code === 'P2002') {
      return NextResponse.json({ error: 'An account already exists for that email — please sign in instead.' }, { status: 409 });
    }
    throw err;
  }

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

  return NextResponse.json({ ok: true });
}

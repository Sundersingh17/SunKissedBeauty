import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { contactFormSchema } from '@/types/schemas';
import { triggerN8nWebhook } from '@/lib/n8n';
import { checkContactRateLimit, getClientIp } from '@/lib/ratelimit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rateLimit = await checkContactRateLimit(ip);
  if (!rateLimit.success) {
    return NextResponse.json({ error: 'Too many messages sent. Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = contactFormSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const lead = await prisma.contactLead.create({ data: parsed.data });

  await triggerN8nWebhook(process.env.N8N_CONTACT_LEAD_WEBHOOK, lead);

  return NextResponse.json({ ok: true, leadId: lead.id }, { status: 201 });
}

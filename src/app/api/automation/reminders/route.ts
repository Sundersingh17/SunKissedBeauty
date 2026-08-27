import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { secureCompare } from '@/lib/secureCompare';

function parseTimeLabel(label: string) {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';
  if (hour === 12) hour = isPM ? 12 : 0;
  else if (isPM) hour += 12;
  return { hour, minute };
}

type ReminderCandidate = Awaited<ReturnType<typeof prisma.booking.findMany<{
  where: { status: 'CONFIRMED'; reminderSentAt: null };
  include: { customer: true; service: true; package: true };
}>>>[number];

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-automation-secret');
  if (!process.env.N8N_AUTOMATION_SECRET || !secret || !secureCompare(secret, process.env.N8N_AUTOMATION_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const candidates = await prisma.booking.findMany({
    where: { status: 'CONFIRMED', reminderSentAt: null },
    include: { customer: true, service: true, package: true },
  });

  const now = new Date();
  const windowStart = new Date(now.getTime() + 30 * 60 * 1000);
  const windowEnd = new Date(now.getTime() + 60 * 60 * 1000);

  const due = candidates.filter((b: ReminderCandidate) => {
    const time = parseTimeLabel(b.startTime);
    if (!time) return false;
    const apptDate = new Date(b.bookingDate);
    apptDate.setHours(time.hour, time.minute, 0, 0);
    return apptDate >= windowStart && apptDate <= windowEnd;
  });

  await prisma.booking.updateMany({
    where: { id: { in: due.map((b: ReminderCandidate) => b.id) } },
    data: { reminderSentAt: now },
  });

  const reminders = due.map((b: ReminderCandidate) => ({
    bookingId: b.id,
    customerName: `${b.customer.firstName} ${b.customer.lastName}`,
    customerEmail: b.customer.email,
    customerPhone: b.customer.phone,
    service: b.service.name,
    package: b.package?.name ?? null,
    bookingDate: b.bookingDate,
    startTime: b.startTime,
  }));

  return NextResponse.json({ reminders });
}

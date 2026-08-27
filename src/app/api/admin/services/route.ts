import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { serviceInputSchema } from '@/types/schemas';

export async function GET() {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const services = await prisma.service.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ services });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = serviceInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const service = await prisma.service.create({ data: parsed.data });

  // The home/services pages cache the service list for 60s (ISR), and /api/services
  // (called by the booking flow's service picker) has the same 60s cache on itself.
  // Without all three, a newly created (or price-changed) service wouldn't show up
  // anywhere on the public site — including mid-booking — until the cache expired on
  // its own; this forces all three to refresh immediately instead.
  revalidatePath('/');
  revalidatePath('/services');
  revalidatePath('/api/services');

  return NextResponse.json({ service }, { status: 201 });
}

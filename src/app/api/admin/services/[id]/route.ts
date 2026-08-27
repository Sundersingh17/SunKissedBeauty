import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { serviceInputSchema } from '@/types/schemas';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = serviceInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const service = await prisma.service.update({ where: { id: params.id }, data: parsed.data });

  // Without this, a price (or any other) edit here sits in the DB but the public
  // home/services pages — and the /api/services endpoint the booking flow's picker calls —
  // keep serving their cached (stale) snapshot for up to 60s, and indefinitely if nothing
  // happens to request that path again after the window passes.
  revalidatePath('/');
  revalidatePath('/services');
  revalidatePath('/api/services');

  return NextResponse.json({ service });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Soft delete: a hard delete would fail/cascade oddly if bookings reference this service.
  await prisma.service.update({ where: { id: params.id }, data: { isActive: false } });

  revalidatePath('/');
  revalidatePath('/services');
  revalidatePath('/api/services');

  return NextResponse.json({ ok: true });
}

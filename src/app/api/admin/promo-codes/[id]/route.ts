import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { promoCodeInputSchema } from '@/types/schemas';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = promoCodeInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const { expiresAt, ...rest } = parsed.data;
  const promo = await prisma.promoCode.update({
    where: { id: params.id },
    data: { ...rest, ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}) },
  });
  return NextResponse.json({ promo });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.promoCode.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

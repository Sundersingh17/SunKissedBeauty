import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { packageInputSchema } from '@/types/schemas';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = packageInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const pkg = await prisma.package.update({ where: { id: params.id }, data: parsed.data });

  revalidatePath('/');
  revalidatePath('/packages');
  revalidatePath('/api/packages');

  return NextResponse.json({ package: pkg });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.package.update({ where: { id: params.id }, data: { isActive: false } });

  revalidatePath('/');
  revalidatePath('/packages');
  revalidatePath('/api/packages');

  return NextResponse.json({ ok: true });
}

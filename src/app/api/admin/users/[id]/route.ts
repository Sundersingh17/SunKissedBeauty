import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { updateUserSchema } from '@/types/schemas';

async function countOtherAdmins(excludeUserId: string) {
  return prisma.user.count({ where: { role: 'ADMIN', id: { not: excludeUserId } } });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.role === 'STAFF') {
    const target = await prisma.user.findUnique({ where: { id: params.id } });
    if (target?.role === 'ADMIN' && (await countOtherAdmins(params.id)) === 0) {
      return NextResponse.json({ error: 'Cannot demote the last remaining admin.' }, { status: 409 });
    }
  }

  const { password, ...rest } = parsed.data;
  const data: any = { ...rest };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.update({
    where: { id: params.id },
    data,
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  return NextResponse.json({ user });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (target?.role === 'ADMIN' && (await countOtherAdmins(params.id)) === 0) {
    return NextResponse.json({ error: 'Cannot delete the last remaining admin.' }, { status: 409 });
  }

  await prisma.user.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

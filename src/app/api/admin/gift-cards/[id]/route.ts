import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const isActive = typeof body.isActive === 'boolean' ? body.isActive : undefined;
  if (isActive === undefined) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  const giftCard = await prisma.giftCard.update({ where: { id: params.id }, data: { isActive } });
  return NextResponse.json({ giftCard });
}

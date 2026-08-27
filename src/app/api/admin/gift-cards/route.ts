import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';

export async function GET() {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const giftCards = await prisma.giftCard.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ giftCards });
}

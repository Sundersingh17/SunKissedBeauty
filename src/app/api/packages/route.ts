import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// See the matching comment in /api/services — same reasoning applies here.
export const revalidate = 60;

export async function GET() {
  const packages = await prisma.package.findMany({
    where: { isActive: true },
    orderBy: { price: 'asc' },
  });
  return NextResponse.json({ packages });
}

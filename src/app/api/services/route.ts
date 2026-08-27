import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Matches the revalidate window used by the pages that show the same data (home,
// /services) — without this, Next.js 14 caches this GET handler indefinitely by default
// (same as a page would be), so a price change made in the admin panel wouldn't show up
// here — and this is the endpoint the booking flow's service picker actually calls.
export const revalidate = 60;

export async function GET() {
  const services = await prisma.service.findMany({
    where: { isActive: true },
    orderBy: { basePrice: 'asc' },
  });
  return NextResponse.json({ services });
}

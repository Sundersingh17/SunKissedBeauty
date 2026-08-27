import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';

export async function GET(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const [services, favorites] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } }),
    prisma.favoriteService.findMany({ where: { customerId } }),
  ]);

  const favoriteIds = new Set(favorites.map((f: { serviceId: string }) => f.serviceId));
  return NextResponse.json({
    services: services.map((s: { id: string; name: string; basePrice: unknown }) => ({ id: s.id, name: s.name, basePrice: s.basePrice, isFavorite: favoriteIds.has(s.id) })),
  });
}

export async function POST(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json();
  const serviceId = body.serviceId as string;
  if (!serviceId) return NextResponse.json({ error: 'Missing serviceId' }, { status: 400 });

  const existing = await prisma.favoriteService.findUnique({
    where: { customerId_serviceId: { customerId, serviceId } },
  });

  if (existing) {
    await prisma.favoriteService.delete({ where: { id: existing.id } });
    return NextResponse.json({ isFavorite: false });
  } else {
    await prisma.favoriteService.create({ data: { customerId, serviceId } });
    return NextResponse.json({ isFavorite: true });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { galleryItemInputSchema } from '@/types/schemas';

export async function GET() {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.galleryItem.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = galleryItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const item = await prisma.galleryItem.create({ data: parsed.data });

  // The homepage gallery section reads featured items via ISR (60s cache) — without this,
  // a newly added photo wouldn't show up on the public site until that cache happened to
  // expire on its own.
  revalidatePath('/');

  return NextResponse.json({ item }, { status: 201 });
}

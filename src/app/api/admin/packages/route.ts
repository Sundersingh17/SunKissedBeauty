import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { packageInputSchema } from '@/types/schemas';

export async function GET() {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const packages = await prisma.package.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ packages });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = packageInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const pkg = await prisma.package.create({ data: parsed.data });

  revalidatePath('/');
  revalidatePath('/packages');
  revalidatePath('/api/packages');

  return NextResponse.json({ package: pkg }, { status: 201 });
}

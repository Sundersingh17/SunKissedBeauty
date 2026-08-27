import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { testimonialInputSchema } from '@/types/schemas';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = testimonialInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const { imageUrl, ...rest } = parsed.data;
  const testimonial = await prisma.testimonial.update({
    where: { id: params.id },
    data: { ...rest, ...(imageUrl !== undefined ? { imageUrl: imageUrl || null } : {}) },
  });

  revalidatePath('/');

  return NextResponse.json({ testimonial });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await prisma.testimonial.delete({ where: { id: params.id } });

  revalidatePath('/');

  return NextResponse.json({ ok: true });
}

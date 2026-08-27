import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireAdminRoleSession } from '@/lib/admin-auth';
import { testimonialInputSchema } from '@/types/schemas';

export async function GET() {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const testimonials = await prisma.testimonial.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ testimonials });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminRoleSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = testimonialInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 });
  }

  const { imageUrl, ...rest } = parsed.data;
  const testimonial = await prisma.testimonial.create({ data: { ...rest, imageUrl: imageUrl || null } });

  // The homepage testimonials section only reads approved reviews via ISR (60s cache) —
  // without this, a newly added/approved review wouldn't show up on the public site until
  // that cache happened to expire on its own.
  revalidatePath('/');

  return NextResponse.json({ testimonial }, { status: 201 });
}

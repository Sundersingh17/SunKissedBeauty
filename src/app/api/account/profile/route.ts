import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerIdFromRequest } from '@/lib/customerAuth';
import { z } from 'zod';

const updateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  const customerId = getCustomerIdFromRequest(req);
  if (!customerId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }

  const customer = await prisma.customer.update({ where: { id: customerId }, data: parsed.data });
  return NextResponse.json({
    customer: { firstName: customer.firstName, lastName: customer.lastName, phone: customer.phone },
  });
}

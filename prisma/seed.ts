import { PrismaClient, PackageTier } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // --- Services ---
  const services = [
    { name: 'Manicure', description: 'Shape, cuticle care & polish in classic or gel finish.', durationMinutes: 45, basePrice: 35, category: 'nails' },
    { name: 'Pedicure', description: 'Soak, exfoliation and polish for tired, well-earned feet.', durationMinutes: 60, basePrice: 45, category: 'nails' },
    { name: 'Facial', description: 'Cleansing, brightening and hydration rituals by skin type.', durationMinutes: 60, basePrice: 60, category: 'skin' },
    { name: 'Bridal Makeup', description: 'Trial + wedding-day artistry, touch-up kit included.', durationMinutes: 90, basePrice: 180, category: 'bridal' },
    { name: 'Custom Package', description: 'Combine any services into one seamless appointment.', durationMinutes: 120, basePrice: 180, category: 'custom' },
  ];

  for (const s of services) {
    await prisma.service.upsert({
      where: { id: s.name.toLowerCase().replace(/\s+/g, '-') },
      update: {},
      create: { id: s.name.toLowerCase().replace(/\s+/g, '-'), ...s },
    });
  }

  // --- Packages ---
  const packages = [
    { id: 'silver', name: 'The Essentials', type: PackageTier.SILVER, price: 180, description: '60-min bridal makeup, skin prep, false lashes, 1hr retouch.', featured: false },
    { id: 'gold', name: 'The Signature', type: PackageTier.GOLD, price: 320, description: '90-min bridal makeup + hair styling, trial included, 3hr on-site, airbrush finish.', featured: true },
    { id: 'platinum', name: 'The Full Affair', type: PackageTier.PLATINUM, price: 520, description: 'Full bridal party styling, two trials, full-day on-site artist, lash bar.', featured: false },
  ];

  for (const p of packages) {
    await prisma.package.upsert({
      where: { id: p.id },
      update: {},
      create: p,
    });
  }

  // --- Gallery (placeholder photos — replace via /admin/gallery) ---
  const galleryItems = [
    { title: 'Bridal', imageUrl: 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=600&auto=format&fit=crop', category: 'bridal', isFeatured: true },
    { title: 'Editorial', imageUrl: 'https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=600&auto=format&fit=crop', category: 'editorial', isFeatured: true },
    { title: 'Facial', imageUrl: 'https://images.unsplash.com/photo-1487412912498-0447579145d6?q=80&w=600&auto=format&fit=crop', category: 'skin', isFeatured: true },
    { title: 'Nails', imageUrl: 'https://images.unsplash.com/photo-1610992015732-2449b76344bc?q=80&w=600&auto=format&fit=crop', category: 'nails', isFeatured: true },
  ];
  for (const g of galleryItems) {
    const existing = await prisma.galleryItem.findFirst({ where: { title: g.title, imageUrl: g.imageUrl } });
    if (!existing) await prisma.galleryItem.create({ data: g });
  }

  // --- Testimonials (placeholder quotes — replace via /admin/testimonials) ---
  const testimonials = [
    { customerName: 'Amara O.', quote: 'My wedding makeup lasted through happy tears and a rainy reception. Somehow still photographed perfectly at midnight.', rating: 5, approved: true },
    { customerName: 'Priya S.', quote: 'Booked a facial on a whim before a work trip. Left glowing and re-booked before I even got to my car.', rating: 5, approved: true },
    { customerName: 'Riya K.', quote: 'Platinum was worth every rupee — the whole bridal party looked cohesive without looking identical.', rating: 5, approved: true },
  ];
  for (const t of testimonials) {
    const existing = await prisma.testimonial.findFirst({ where: { customerName: t.customerName, quote: t.quote } });
    if (!existing) await prisma.testimonial.create({ data: t });
  }

  // --- Admin user ---
  const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@sunkissedbeauty.studio';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'change-this-before-seeding';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'Studio Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log('Seed complete. Admin login:', adminEmail);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

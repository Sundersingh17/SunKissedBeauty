export const revalidate = 60;

import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import type { Service } from '@prisma/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Services — SunKissed Beauty',
  description: 'Manicure, pedicure, facial, and bridal makeup services at SunKissed Beauty — book online in minutes.',
};

export default async function ServicesPage() {
  const services = await prisma.service.findMany({ where: { isActive: true }, orderBy: { basePrice: 'asc' } });

  return (
    <>
      <Header />
      <main className="site-section wrap" style={{ paddingTop: 170 }}>
        <p className="eyebrow">What We Do</p>
        <h1 style={{ fontSize: 40, marginTop: 8, marginBottom: 40 }}>Services</h1>
        <div className="service-grid">
          {services.map((s: Service) => (
            <div key={s.id} className="service-card">
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <div className="price-tag">From ₹{Number(s.basePrice).toFixed(0)} · {s.durationMinutes} min</div>
              <Link href={`/booking?serviceId=${s.id}`} className="btn-ghost" style={{ display: 'inline-block', marginTop: 16 }}>
                Book this service →
              </Link>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}

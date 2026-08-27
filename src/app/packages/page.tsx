export const revalidate = 60;

import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import type { Package } from '@prisma/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Bridal Packages — SunKissed Beauty',
  description: 'Silver, Gold, and Platinum bridal makeup packages at SunKissed Beauty — compare tiers and book online.',
};

export default async function PackagesPage() {
  const packages = await prisma.package.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } });

  return (
    <>
      <Header />
      <main className="site-section wrap" style={{ paddingTop: 170 }}>
        <p className="eyebrow">Bridal Packages</p>
        <h1 style={{ fontSize: 40, marginTop: 8, marginBottom: 40 }}>Silver, Gold &amp; Platinum</h1>
        <div className="package-grid">
          {packages.map((p: Package) => (
            <div key={p.id} className={`package-card ${p.featured ? 'featured' : ''}`}>
              {p.featured && <span className="badge">Most Booked</span>}
              <p className="eyebrow">{p.type}</p>
              <h3>{p.name}</h3>
              <div className="price">₹{Number(p.price).toFixed(0)}</div>
              <p style={{ fontSize: 14, opacity: 0.85 }}>{p.description}</p>
              <Link href={`/booking?packageId=${p.id}`} className="btn-select">Choose {p.type.toLowerCase()}</Link>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}

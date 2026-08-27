// Regenerate this page from the database at most once every 60 seconds instead of
// querying on every single request — services/packages/gallery/testimonials don't
// change second-to-second, so this trades a little staleness for a much faster page.
// Admin edits (e.g. via /admin/gallery) show up within 60s automatically.
export const revalidate = 60;

import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import type { Service, Package, GalleryItem, Testimonial } from '@prisma/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FaqAccordion from '@/components/FaqAccordion';
import NewsletterForm from '@/components/NewsletterForm';
import Reveal from '@/components/Reveal';
import GalleryLightbox from '@/components/GalleryLightbox';

// Deterministic positions for the 16 "vanity mirror" bulbs around the hero frame.
function bulbPositions() {
  const total = 16;
  const positions: { left: string; top: string; delay: string }[] = [];
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2;
    const rx = 52, ry = 48;
    const x = 50 + rx * Math.cos(angle);
    const y = 50 + ry * Math.sin(angle);
    positions.push({ left: `${x}%`, top: `${y}%`, delay: `${i * 0.15}s` });
  }
  return positions;
}

export default async function HomePage() {
  const [services, packages, galleryItems, testimonials] = await Promise.all([
    prisma.service.findMany({ where: { isActive: true }, orderBy: { basePrice: 'asc' } }),
    prisma.package.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } }),
    prisma.galleryItem.findMany({ where: { isFeatured: true }, orderBy: { createdAt: 'desc' }, take: 4 }),
    prisma.testimonial.findMany({ where: { approved: true }, orderBy: { createdAt: 'desc' }, take: 3 }),
  ]);


  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    name: 'SunKissed Beauty',
    description: 'Bridal & editorial beauty studio offering manicure, pedicure, facials and bridal makeup.',
    address: { '@type': 'PostalAddress', addressLocality: 'Thane', addressRegion: 'Maharashtra', addressCountry: 'IN' },
    telephone: '+91-98765-43210',
    priceRange: '₹₹',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Services',
      itemListElement: services.map((s: Service) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.name, description: s.description ?? undefined },
        price: Number(s.basePrice),
        priceCurrency: 'INR',
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <Header />
      <main>
        {/* HERO */}
        <section className="hero wrap">
          <div>
            <p className="eyebrow">Bridal &amp; Editorial Beauty Studio</p>
            <h1>Radiance,<br />by <em>appointment.</em></h1>
            <p className="sub">
              Manicure, facial and bridal makeup artistry for the moments you&apos;ll remember longest — crafted with
              premium products and a steady, unhurried hand.
            </p>
            <div className="hero-ctas">
              <Link href="/booking" className="btn-primary">
                Book Your Glow
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link href="/#packages" className="btn-ghost">Compare packages</Link>
            </div>
            <div className="stats-row">
              <div><strong>1,200+</strong><span>Brides Styled</span></div>
              <div><strong>4.9 / 5</strong><span>Average Rating</span></div>
              <div><strong>9 yrs</strong><span>Studio Experience</span></div>
            </div>
          </div>
          <div className="mirror-wrap">
            <div className="mirror-frame">
              {bulbPositions().map((b, i) => (
                <div key={i} className="bulb" style={{ left: b.left, top: b.top, animationDelay: b.delay }} />
              ))}
              <div className="mirror-glass">
                <Image
                  src="https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?q=80&w=800&auto=format&fit=crop"
                  alt="Bridal makeup styling"
                  fill
                  sizes="(max-width: 768px) 90vw, 420px"
                  style={{ objectFit: 'cover' }}
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        <div className="trust">
          <div className="wrap">
            <span>Bridal Makeup</span><span>Facials</span><span>Manicure &amp; Pedicure</span><span>Editorial Styling</span><span>Gift Cards</span>
          </div>
        </div>

        {/* ABOUT */}
        <section id="about" className="site-section wrap">
          <Reveal>
            <div className="about-grid">
              <div className="mirror-frame" style={{ maxWidth: 340 }}>
                <div className="mirror-glass">
                  <Image
                    src="https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=800&auto=format&fit=crop"
                    alt="Makeup artist at work"
                    fill
                    sizes="(max-width: 768px) 90vw, 340px"
                    style={{ objectFit: 'cover' }}
                  />
                </div>
              </div>
              <div>
                <p className="eyebrow">Our Story</p>
                <h2>A quieter kind of glam.</h2>
                <div className="arc-divider" />
                <p style={{ color: 'var(--espresso-soft)', maxWidth: 480 }}>
                  SunKissed Beauty began as a single vanity chair and a promise: every client leaves looking like the
                  best version of themselves, not someone else. Today our studio blends bridal expertise with everyday
                  skincare, using techniques trained across three continents and products chosen for how they photograph
                  — not just how they feel.
                </p>
                <p style={{ color: 'var(--espresso-soft)', maxWidth: 480, marginTop: 16 }}>
                  Whether it&apos;s your wedding morning or a Tuesday facial, the chair is warmed the same way for everyone.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* SERVICES */}
        <section id="services" className="site-section wrap">
          <Reveal>
            <div className="section-head center">
              <p className="eyebrow">What We Do</p>
              <h2>Services, tailored to the occasion</h2>
              <p>From a lunchtime manicure to a full bridal trial — every service starts with a five-minute consultation.</p>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="service-grid">
              {services.map((s: Service) => (
                <Link key={s.id} href={`/booking?serviceId=${s.id}`} className="service-card">
                  <h3>{s.name}</h3>
                  <p>{s.description}</p>
                  <div className="price-tag">From ₹{Number(s.basePrice).toFixed(0)}</div>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>

        {/* PACKAGES */}
        <section id="packages" className="site-section" style={{ background: 'var(--ivory-deep)' }}>
          <div className="wrap">
            <Reveal>
              <div className="section-head center">
                <p className="eyebrow">Bridal Packages</p>
                <h2>Silver, Gold &amp; Platinum</h2>
                <p>Every tier includes a pre-event consultation and a touch-up kit for the day itself.</p>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="package-grid">
                {packages.map((p: Package) => (
                  <div key={p.id} className={`package-card ${p.featured ? 'featured' : ''}`}>
                    {p.featured && <span className="badge">Most Booked</span>}
                    <p className="eyebrow">{p.type}</p>
                    <h3>{p.name}</h3>
                    <div className="price">₹{Number(p.price).toFixed(0)} <span style={{ fontSize: 14, fontFamily: 'var(--font-manrope)' }}>/ session</span></div>
                    <p style={{ fontSize: 14, opacity: 0.85 }}>{p.description}</p>
                    <Link href={`/booking?packageId=${p.id}`} className="btn-select">Choose {p.type.toLowerCase()}</Link>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* GALLERY */}
        <section id="gallery" className="site-section wrap">
          <Reveal>
            <div className="section-head center">
              <p className="eyebrow">Portfolio</p>
              <h2>Recent work</h2>
              <p>A glimpse from the studio floor — real clients, real light.</p>
            </div>
          </Reveal>
          {galleryItems.length > 0 ? (
            <Reveal delay={100}>
              <GalleryLightbox photos={galleryItems.map((g: GalleryItem) => ({ imageUrl: g.imageUrl, title: g.title }))} />
            </Reveal>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--espresso-soft)' }}>
              Photos coming soon — add some from the admin dashboard.
            </p>
          )}
        </section>

        {/* TESTIMONIALS */}
        <section id="testimonials" className="site-section" style={{ background: 'var(--ivory-deep)' }}>
          <div className="wrap">
            <Reveal>
              <div className="section-head center">
                <p className="eyebrow">Kind Words</p>
                <h2>From our clients</h2>
              </div>
            </Reveal>
            {testimonials.length > 0 ? (
              <Reveal delay={100}>
                <div className="testi-track">
                  {testimonials.map((t: Testimonial) => (
                    <div key={t.id} className="testi-card">
                      <span className="quote-mark">&quot;</span>
                      <p>{t.quote}</p>
                      <div className="stars">{'★'.repeat(t.rating)}</div>
                      <div className="testi-person">
                        <div className="testi-avatar">{t.customerName.charAt(0)}</div>
                        <div>
                          <strong style={{ fontSize: 14 }}>{t.customerName}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            ) : (
              <p style={{ textAlign: 'center', color: 'var(--espresso-soft)' }}>
                Reviews coming soon — add some from the admin dashboard.
              </p>
            )}
          </div>
        </section>

        {/* BOOKING CTA */}
        <section className="site-section wrap" style={{ textAlign: 'center' }}>
          <Reveal>
            <div className="section-head center">
              <p className="eyebrow">Book an Appointment</p>
              <h2>Six simple steps to your seat in the chair</h2>
              <p>No account needed to get started.</p>
            </div>
            <Link href="/booking" className="btn-primary">Start Booking</Link>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq" className="site-section wrap" style={{ maxWidth: 820 }}>
          <Reveal>
            <div className="section-head center" style={{ margin: '0 auto 48px' }}>
              <p className="eyebrow">Good to Know</p>
              <h2>Frequently asked questions</h2>
            </div>
            <FaqAccordion />
          </Reveal>
        </section>

        {/* CONTACT / NEWSLETTER */}
        <section className="site-section" style={{ background: 'var(--ivory-deep)' }}>
          <Reveal>
            <div className="wrap contact-grid">
              <div>
                <p className="eyebrow">Get in Touch</p>
                <h2 style={{ marginTop: 12 }}>Questions before you book?</h2>
                <p style={{ color: 'var(--espresso-soft)', marginTop: 16, maxWidth: 420 }}>
                  Send us a note and we&apos;ll get back to you within a day.
                </p>
                <Link href="/contact" className="btn-primary" style={{ marginTop: 24 }}>Go to contact form</Link>
              </div>
              <NewsletterForm />
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

const ADMIN_ONLY_LINKS = [
  { href: '/admin/services', label: 'Services' },
  { href: '/admin/packages', label: 'Packages' },
  { href: '/admin/gallery', label: 'Gallery' },
  { href: '/admin/testimonials', label: 'Testimonials' },
  { href: '/admin/promo-codes', label: 'Promo Codes' },
  { href: '/admin/gift-cards', label: 'Gift Cards' },
  { href: '/admin/users', label: 'Staff' },
];

export default function AdminHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const isAdmin = role === 'ADMIN';

  const links = [{ href: '/admin', label: 'Dashboard' }, ...(isAdmin ? ADMIN_ONLY_LINKS : [])];

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 32, paddingBottom: 20, borderBottom: '1px solid var(--line)' }}>
      <nav style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            style={{
              fontSize: 13.5,
              fontWeight: 700,
              paddingBottom: 4,
              borderBottom: pathname === link.href ? '2px solid var(--rosegold)' : '2px solid transparent',
              color: pathname === link.href ? 'var(--espresso)' : 'var(--espresso-soft)',
              transition: 'color .2s ease, border-color .2s ease',
            }}
          >
            {link.label}
          </Link>
        ))}
        {!isAdmin && role === 'STAFF' && (
          <span style={{ fontSize: 12, color: 'var(--espresso-soft)', alignSelf: 'center' }}>Staff view</span>
        )}
      </nav>
      <button
        onClick={() => signOut({ callbackUrl: '/admin/login' })}
        className="btn-ghost"
        style={{ fontSize: 13, cursor: 'pointer', background: 'none', border: 'none' }}
      >
        Sign out
      </button>
    </div>
  );
}

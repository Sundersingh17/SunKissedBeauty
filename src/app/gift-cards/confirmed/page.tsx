import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';

export default function GiftCardConfirmedPage({ searchParams }: { searchParams: { code?: string; error?: string } }) {
  const { code, error } = searchParams;

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 560, paddingTop: 170, paddingBottom: 100, textAlign: 'center' }}>
        {error && (
          <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)', textAlign: 'left' }}>
            Something went wrong confirming your gift card purchase. If money was deducted, contact us and we&apos;ll sort it out.
          </div>
        )}
        {code ? (
          <>
            <h1 style={{ fontSize: 30, marginBottom: 12 }}>Your gift card is ready!</h1>
            <div className="confirm-card">
              <div className="confirm-row"><span>Gift card code</span><strong>{code}</strong></div>
            </div>
            <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: 20 }}>
              A copy has been emailed too. This code can be entered at checkout on any future booking.
            </p>
          </>
        ) : (
          <h1 style={{ fontSize: 26 }}>We couldn&apos;t find that gift card.</h1>
        )}
        <Link href="/" className="btn-primary" style={{ marginTop: 32, display: 'inline-flex' }}>Back to home</Link>
      </main>
      <Footer />
    </>
  );
}

import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const dynamic = 'force-dynamic';

export default async function BookingConfirmedPage({
  searchParams,
}: {
  searchParams: { bookingId?: string; error?: string };
}) {
  const { bookingId, error } = searchParams;

  const booking = bookingId
    ? await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { service: true, package: true, customer: true },
      })
    : null;

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 640, paddingTop: 170, paddingBottom: 100, textAlign: 'center' }}>
        {error && (
          <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)', textAlign: 'left' }}>
            {error === 'verification_failed' &&
              'We could not verify this payment automatically. If money was deducted, it will be reconciled shortly — contact us with your booking reference if you do not hear back within a day.'}
            {error === 'not_found' && 'We could not find that booking. If you completed a payment, contact us with your payment reference.'}
            {error === 'missing_fields' && 'Something went wrong completing the payment. Please contact us if money was deducted.'}
          </div>
        )}

        {booking ? (
          <>
            <h1 style={{ fontSize: 30, marginBottom: 12 }}>
              {booking.paymentStatus === 'UNPAID' ? 'Booking received' : "You're all booked!"}
            </h1>
            <p style={{ color: 'var(--espresso-soft)', marginBottom: 24 }}>
              {booking.paymentStatus === 'UNPAID'
                ? "We're still confirming your payment — this page will update automatically once it's done. If this doesn't resolve in a few minutes, contact us."
                : 'A confirmation email is on its way.'}
            </p>
            <div className="confirm-card">
              <div className="confirm-row"><span>Booking reference</span><strong>{booking.id}</strong></div>
              <div className="confirm-row"><span>Service</span><strong>{booking.service.name}{booking.package ? ` — ${booking.package.name}` : ''}</strong></div>
              <div className="confirm-row"><span>Date &amp; time</span><strong>{new Date(booking.bookingDate).toLocaleDateString()} · {booking.startTime}</strong></div>
              <div className="confirm-row"><span>Status</span><strong>{booking.status}</strong></div>
              <div className="confirm-row"><span>Payment</span><strong>{booking.paymentStatus}</strong></div>
              <div className="confirm-row"><span>Confirmation sent to</span><strong>{booking.customer.email}</strong></div>
            </div>
            <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: 20 }}>
              Need to reschedule or cancel later? Save your booking reference above — manage it anytime at{' '}
              <Link href="/manage-booking" style={{ textDecoration: 'underline' }}>/manage-booking</Link>.
            </p>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 12 }}>We couldn&apos;t find that booking</h1>
            <p style={{ color: 'var(--espresso-soft)' }}>
              If you completed a payment, please contact us with your payment reference and we&apos;ll sort it out.
            </p>
          </>
        )}

        <Link href="/" className="btn-primary" style={{ marginTop: 32, display: 'inline-flex' }}>Back to home</Link>
      </main>
      <Footer />
    </>
  );
}

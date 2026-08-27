import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = { title: 'Refund & Cancellation Policy — SunKissed Beauty' };

export default function RefundPolicyPage() {
  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 820, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Legal</p>
        <h1 style={{ fontSize: 36, marginTop: 8, marginBottom: 32 }}>Refund &amp; Cancellation Policy</h1>
        <div style={{ color: 'var(--espresso-soft)', lineHeight: 1.8, fontSize: 15 }}>
          <p><em>Last updated: [DATE — fill in before publishing]</em></p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>Rescheduling</h3>
          <p>You may reschedule your appointment free of charge up to 48 hours before your scheduled time. Your
            deposit carries over to the new date. To reschedule, contact us at [YOUR CONTACT EMAIL] or [YOUR PHONE
            NUMBER] referencing your booking confirmation.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>Cancellations by the client</h3>
          <ul style={{ paddingLeft: 20 }}>
            <li style={{ marginBottom: 8 }}>Cancelled 48+ hours before the appointment: deposit refunded in full.</li>
            <li style={{ marginBottom: 8 }}>Cancelled within 48 hours of the appointment: deposit is non-refundable,
              as it reserves your time slot and prevents us from offering it to another client on short notice.</li>
            <li style={{ marginBottom: 8 }}>No-shows: deposit is forfeited.</li>
          </ul>
          <p>[REPLACE — adjust these windows/percentages to match your actual business policy before publishing.]</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>Cancellations by SunKissed Beauty</h3>
          <p>In the rare case that we need to cancel or reschedule an appointment (illness, emergency, etc.), you
            will be offered a full refund of your deposit or the option to rebook at no additional cost.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>Refund processing time</h3>
          <p>Approved refunds are processed back to your original payment method via Razorpay within 5–7 business
            days, depending on your bank or payment provider.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>How to cancel or check a booking</h3>
          <p>Use our <a href="/manage-booking" style={{ textDecoration: 'underline' }}>Manage Booking</a> page —
            enter your booking reference (from your confirmation email) and the email address you booked with to
            look up your appointment and cancel it directly. If you have any trouble, email [YOUR CONTACT EMAIL]
            with your booking reference, or use the contact form on our
            <a href="/contact" style={{ textDecoration: 'underline' }}> Contact page</a>.</p>

          <p style={{ marginTop: 32, padding: 16, borderRadius: 12, background: 'var(--ivory-deep)', fontSize: 13 }}>
            This is a starting template, not legal advice — but functionally, this exact page (with real, accurate
            terms) is one of the things Razorpay&apos;s activation review checks for before approving live payments,
            so make sure the policy above matches what you actually intend to honor before submitting for review.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}

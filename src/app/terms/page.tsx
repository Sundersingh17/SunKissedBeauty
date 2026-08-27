import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = { title: 'Terms & Conditions — SunKissed Beauty' };

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 820, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Legal</p>
        <h1 style={{ fontSize: 36, marginTop: 8, marginBottom: 32 }}>Terms &amp; Conditions</h1>
        <div style={{ color: 'var(--espresso-soft)', lineHeight: 1.8, fontSize: 15 }}>
          <p><em>Last updated: [DATE — fill in before publishing]</em></p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>1. Services</h3>
          <p>SunKissed Beauty offers beauty and makeup services including manicure, pedicure, facial, and bridal
            makeup, as described on our Services and Packages pages. Prices shown are current at time of booking and
            may change for future bookings.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>2. Bookings and deposits</h3>
          <p>A booking is only confirmed once the required deposit (30% of the total service/package price) has been
            successfully paid through our payment processor, Razorpay. The remaining balance is due on the day of
            service unless otherwise agreed.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>3. Rescheduling and cancellations</h3>
          <p>See our <a href="/refund-policy" style={{ textDecoration: 'underline' }}>Refund &amp; Cancellation
            Policy</a> for full details on rescheduling, cancellations, and deposit refunds.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>4. Client conduct and health disclosures</h3>
          <p>Clients are responsible for disclosing any relevant allergies, skin sensitivities, or medical conditions
            at the time of booking or before their appointment begins. We reserve the right to decline or modify a
            service where a disclosed condition makes it unsafe to proceed.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>5. Limitation of liability</h3>
          <p>While we take care in providing our services, SunKissed Beauty is not liable for allergic reactions or
            adverse effects arising from undisclosed allergies or sensitivities. [REPLACE — have a lawyer review this
            section specifically; liability clauses need to match your actual insurance/business structure.]</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>6. Changes to these terms</h3>
          <p>We may update these terms from time to time. Continued use of our booking services after changes are
            posted constitutes acceptance of the updated terms.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>7. Contact us</h3>
          <p>Questions about these terms can be sent to [YOUR CONTACT EMAIL] or [YOUR PHONE NUMBER].</p>

          <p style={{ marginTop: 32, padding: 16, borderRadius: 12, background: 'var(--ivory-deep)', fontSize: 13 }}>
            This is a starting template, not legal advice. Have it reviewed by a lawyer before publishing, particularly
            sections 4 and 5, which carry real liability implications for a service business.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}

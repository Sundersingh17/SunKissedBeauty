import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = { title: 'Privacy Policy — SunKissed Beauty' };

export default function PrivacyPolicyPage() {
  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 820, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Legal</p>
        <h1 style={{ fontSize: 36, marginTop: 8, marginBottom: 32 }}>Privacy Policy</h1>
        <div style={{ color: 'var(--espresso-soft)', lineHeight: 1.8, fontSize: 15 }}>
          <p><em>Last updated: [DATE — fill in before publishing]</em></p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>1. Who we are</h3>
          <p>
            SunKissed Beauty (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) operates this website and the booking
            services offered on it. This policy explains what personal data we collect, why, and how we handle it.
            [REPLACE — insert your registered business name and address here if operating as a registered entity.]
          </p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>2. Information we collect</h3>
          <p>When you book an appointment or contact us, we collect: your name, email address, phone number,
            appointment preferences, and any notes you choose to share. When you make a payment, our payment
            processor (Razorpay) collects and processes your payment details directly — we do not store your card,
            UPI, or bank details on our own servers.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>3. How we use your information</h3>
          <p>We use your information to: confirm and manage your bookings, send appointment reminders, respond to
            inquiries, and improve our services. We do not sell your personal data to third parties.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>4. Third-party services</h3>
          <p>We use the following third-party services to operate this site: Razorpay (payment processing),
            [YOUR EMAIL/AUTOMATION PROVIDER] (booking confirmations and reminders), and [YOUR HOSTING/DATABASE
            PROVIDER] (Vercel and Supabase) to host the site and store booking data securely. Each of these providers
            has its own privacy policy governing how they handle data on their platforms.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>5. Data retention</h3>
          <p>We retain booking and customer records for as long as necessary to provide our services and comply with
            applicable tax and business record-keeping requirements.</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>6. Your rights</h3>
          <p>You may request access to, correction of, or deletion of your personal data by contacting us at
            [YOUR CONTACT EMAIL].</p>

          <h3 style={{ marginTop: 32, marginBottom: 8, color: 'var(--espresso)' }}>7. Contact us</h3>
          <p>Questions about this policy can be sent to [YOUR CONTACT EMAIL] or [YOUR PHONE NUMBER].</p>

          <p style={{ marginTop: 32, padding: 16, borderRadius: 12, background: 'var(--ivory-deep)', fontSize: 13 }}>
            This is a starting template, not legal advice. Have it reviewed by a lawyer or CA before publishing,
            especially the data-retention and third-party sections, to make sure it accurately reflects your actual
            business setup and complies with applicable law (e.g. India&apos;s DPDP Act).
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}

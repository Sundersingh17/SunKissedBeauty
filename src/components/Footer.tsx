import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <div className="logo" style={{ color: 'var(--ivory)', marginBottom: 14 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="SunKissed Beauty" width={26} height={26} />
              SunKissed <span style={{ color: 'var(--champagne)' }}>Beauty</span>
            </div>
            <p style={{ fontSize: 13.5, opacity: 0.7, maxWidth: 260 }}>
              A bridal &amp; editorial beauty studio, built around one warmed vanity chair.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link href="/#services">Services</Link></li>
              <li><Link href="/#packages">Packages</Link></li>
              <li><Link href="/#gallery">Gallery</Link></li>
            </ul>
          </div>
          <div>
            <h4>Studio</h4>
            <ul>
              <li><Link href="/#about">About</Link></li>
              <li><Link href="/#testimonials">Reviews</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/manage-booking">Manage Booking</Link></li>
              <li><Link href="/gift-cards">Gift Cards</Link></li>
            </ul>
          </div>
          <div>
            <h4>Legal</h4>
            <ul>
              <li><Link href="/privacy-policy">Privacy Policy</Link></li>
              <li><Link href="/terms">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-policy">Refund &amp; Cancellation</Link></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li>hello@sunkissedbeauty.studio</li>
              <li>+91 98765 43210</li>
              <li>Thane, Maharashtra</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 SunKissed Beauty. All rights reserved.</span>
          <span>Built on Next.js, Prisma &amp; Razorpay</span>
        </div>
      </div>
    </footer>
  );
}

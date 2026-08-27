'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

type PageState =
  | { phase: 'loading' }
  | { phase: 'error'; status: string }
  | { phase: 'form'; service: string; package: string | null; customerName: string }
  | { phase: 'submitted' };

const ERROR_COPY: Record<string, { title: string; body: string }> = {
  not_found: {
    title: "We couldn't find that booking",
    body: 'Double-check the link from your email, or reach out to us directly if you think this is a mistake.',
  },
  not_yet: {
    title: 'Not quite yet!',
    body: "This link opens up once your appointment date has passed — we'd love to hear from you after your visit.",
  },
  cancelled: {
    title: 'Nothing to review here',
    body: 'This booking was cancelled, so there\u2019s no appointment to leave a review for.',
  },
  already_reviewed: {
    title: 'You\u2019ve already left a review',
    body: 'Thank you so much for taking the time — it really does help other clients find us.',
  },
};

function StarRating({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? value;

  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 28 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(null)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, lineHeight: 0 }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill={n <= display ? 'var(--rosegold)' : 'none'} stroke="var(--rosegold)" strokeWidth="1.4">
            <path d="M12 2.5l2.9 6.1 6.6.7-4.9 4.5 1.3 6.6L12 17l-5.9 3.4 1.3-6.6L2.5 9.3l6.6-.7L12 2.5z" strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function ReviewPage() {
  const params = useParams();
  const bookingId = params.bookingId as string;

  const [state, setState] = useState<PageState>({ phase: 'loading' });
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/reviews/${bookingId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 'ok') {
          setCustomerName(data.customerName);
          setState({ phase: 'form', service: data.service, package: data.package, customerName: data.customerName });
        } else {
          setState({ phase: 'error', status: data.status });
        }
      })
      .catch(() => setState({ phase: 'error', status: 'not_found' }));
  }, [bookingId]);

  async function handleSubmit() {
    if (quote.trim().length < 10) {
      setError('Please write a little more — a sentence or two is plenty.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/reviews/${bookingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, quote: quote.trim(), customerName: customerName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setState({ phase: 'submitted' });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 640, paddingTop: 160, paddingBottom: 120 }}>
        <div className="booking-panel" style={{ textAlign: 'center' }}>
          {state.phase === 'loading' && (
            <div style={{ padding: '40px 0' }}>
              <div className="skeleton-row" style={{ height: 24, width: '60%', margin: '0 auto 16px' }} />
              <div className="skeleton-row" style={{ height: 16, width: '80%', margin: '0 auto' }} />
            </div>
          )}

          {state.phase === 'error' && (
            <>
              <p className="eyebrow">SunKissed Beauty</p>
              <h1 style={{ fontSize: 28, marginTop: 8, marginBottom: 16 }}>{ERROR_COPY[state.status]?.title || 'Something went wrong'}</h1>
              <p style={{ fontSize: 14.5, color: 'var(--espresso-soft)', maxWidth: 420, margin: '0 auto' }}>
                {ERROR_COPY[state.status]?.body || 'Please try again shortly, or contact us directly.'}
              </p>
            </>
          )}

          {state.phase === 'form' && (
            <>
              <p className="eyebrow">How was your visit?</p>
              <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 8 }}>Tell us about your {state.service}</h1>
              <p style={{ fontSize: 14.5, color: 'var(--espresso-soft)', marginBottom: 32 }}>
                {state.package ? `${state.package} · ` : ''}A quick review helps other clients — and means a lot to us.
              </p>

              <StarRating value={rating} onChange={setRating} />

              <div style={{ textAlign: 'left', marginBottom: 20 }}>
                <label className="field-label">Your name (shown with your review)</label>
                <input
                  className="field-input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  maxLength={100}
                />
              </div>

              <div style={{ textAlign: 'left', marginBottom: 8 }}>
                <label className="field-label">Your review</label>
                <textarea
                  className="field-input"
                  rows={5}
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="What stood out about your appointment?"
                  maxLength={1000}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>

              {error && <p style={{ fontSize: 12.5, color: 'var(--plum)', textAlign: 'left', marginBottom: 16 }}>{error}</p>}

              <p style={{ fontSize: 12, color: 'var(--espresso-soft)', marginBottom: 24 }}>
                Reviews are read by our team before appearing on the site.
              </p>

              <button className="btn-primary" disabled={submitting} onClick={handleSubmit} style={{ width: '100%', justifyContent: 'center' }}>
                {submitting ? 'Submitting…' : 'Submit review'}
              </button>
            </>
          )}

          {state.phase === 'submitted' && (
            <>
              <p className="eyebrow">Thank you</p>
              <h1 style={{ fontSize: 28, marginTop: 8, marginBottom: 16 }}>Your review means the world to us 💛</h1>
              <p style={{ fontSize: 14.5, color: 'var(--espresso-soft)', maxWidth: 420, margin: '0 auto' }}>
                We&apos;ll take a look and it&apos;ll appear on our site soon. We hope to see you again!
              </p>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

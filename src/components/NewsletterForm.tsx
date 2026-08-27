'use client';

import { useState } from 'react';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Newsletter signup', email, message: 'Please add me to the newsletter list.' }),
      });
      if (!res.ok) throw new Error();
      setStatus('sent');
      setEmail('');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="newsletter-box">
      <p className="eyebrow">Stay Glowing</p>
      <h3 style={{ color: 'var(--ivory)', marginTop: 12, fontSize: 26 }}>Beauty tips &amp; early booking slots</h3>
      <p style={{ fontSize: 14, opacity: 0.75, marginTop: 12 }}>
        One email a month. No spam, just seasonal skincare notes and first access to holiday slots.
      </p>
      <form className="newsletter-form" onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? '...' : status === 'sent' ? 'Joined!' : 'Join'}
        </button>
      </form>
      {status === 'error' && <p style={{ fontSize: 12, marginTop: 8, color: 'var(--blush)' }}>Something went wrong — try again.</p>}
    </div>
  );
}

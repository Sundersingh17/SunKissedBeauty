'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch {
      setStatus('error');
    }
  }

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 640, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Get in Touch</p>
        <h1 style={{ fontSize: 40, marginTop: 8, marginBottom: 40 }}>Questions before you book?</h1>

        {status === 'sent' && (
          <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--champagne)' }}>
            Thanks — we&apos;ll be in touch shortly.
          </div>
        )}
        {status === 'error' && (
          <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)' }}>
            Something went wrong sending your message. Please try again.
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input
            className="field-input"
            placeholder="Your name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            className="field-input"
            type="email"
            placeholder="you@email.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <input
            className="field-input"
            type="tel"
            placeholder="Phone (optional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <textarea
            className="field-input"
            placeholder="Tell us a little about what you need..."
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />
          <button type="submit" disabled={status === 'sending'} className="btn-primary" style={{ alignSelf: 'flex-start' }}>
            {status === 'sending' ? 'Sending…' : 'Send Message'}
          </button>
        </form>
      </main>
      <Footer />
    </>
  );
}

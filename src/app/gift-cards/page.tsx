'use client';

import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PRESET_AMOUNTS = [1000, 2500, 5000];

export default function GiftCardsPage() {
  const [amount, setAmount] = useState(2500);
  const [customAmount, setCustomAmount] = useState('');
  const [purchaserName, setPurchaserName] = useState('');
  const [purchaserEmail, setPurchaserEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalAmount = customAmount ? Number(customAmount) : amount;

  async function handlePurchase(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!purchaserName || !purchaserEmail || finalAmount < 100) {
      setError('Please fill in your name, email, and a valid amount (minimum ₹100).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/gift-cards/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: finalAmount, purchaserName, purchaserEmail, recipientName, recipientEmail, message }),
      });
      const orderData = await res.json();
      if (!res.ok) throw new Error(orderData.error || 'Could not start payment.');

      await new Promise<void>((resolve) => {
        if ((window as any).Razorpay) return resolve();
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve();
        document.body.appendChild(script);
      });

      const rzp = new (window as any).Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: 'INR',
        name: 'SunKissed Beauty',
        description: 'Gift card purchase',
        order_id: orderData.orderId,
        prefill: { name: orderData.purchaserName, email: orderData.purchaserEmail },
        callback_url: `${(process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, '')}/api/gift-cards/callback`,
        redirect: true,
        modal: { ondismiss: () => setSubmitting(false) },
      });
      rzp.open();
    } catch (e: any) {
      setError(e.message || 'Something went wrong.');
      setSubmitting(false);
    }
  }

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 620, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Gift Cards</p>
        <h1 style={{ fontSize: 36, marginTop: 8, marginBottom: 16 }}>Give the gift of glow</h1>
        <p style={{ color: 'var(--espresso-soft)', marginBottom: 32 }}>
          Buy a SunKissed Beauty gift card for yourself or someone else — the code arrives by email and can be used
          toward any booking.
        </p>

        <form onSubmit={handlePurchase} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label className="field-label">Amount</label>
            <div className="option-grid">
              {PRESET_AMOUNTS.map((a) => (
                <div
                  key={a}
                  className={`option-card ${!customAmount && amount === a ? 'selected' : ''}`}
                  onClick={() => { setAmount(a); setCustomAmount(''); }}
                >
                  <h4>₹{a.toLocaleString('en-IN')}</h4>
                </div>
              ))}
            </div>
            <input
              className="field-input"
              type="number"
              placeholder="Or enter a custom amount (₹)"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              style={{ marginTop: 12 }}
            />
          </div>

          <div className="option-grid">
            <input className="field-input" placeholder="Your name" value={purchaserName} onChange={(e) => setPurchaserName(e.target.value)} required />
            <input className="field-input" type="email" placeholder="Your email" value={purchaserEmail} onChange={(e) => setPurchaserEmail(e.target.value)} required />
          </div>

          <p style={{ fontSize: 13, color: 'var(--espresso-soft)', margin: 0 }}>Buying for someone else? (optional)</p>
          <div className="option-grid">
            <input className="field-input" placeholder="Recipient name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
            <input className="field-input" type="email" placeholder="Recipient email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
          </div>
          <textarea className="field-input" placeholder="Add a personal message (optional)" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />

          {error && <div style={{ fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)' }}>{error}</div>}

          <button type="submit" className="btn-primary" disabled={submitting} style={{ alignSelf: 'flex-start' }}>
            {submitting ? 'Redirecting…' : `Pay ₹${finalAmount.toLocaleString('en-IN')} & Send`}
          </button>
        </form>
      </main>
      <Footer />
    </>
  );
}

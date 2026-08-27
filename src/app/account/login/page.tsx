'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function AccountLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/account/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send code.');
      setInfo('If that email has an account with us, a 6-digit code is on its way — check your inbox.');
      setStep('code');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/account/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), firstName: firstName.trim(), lastName: lastName.trim(), phone: phone.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create your account.');
      setInfo('Account created — a 6-digit code has been sent to your email.');
      setStep('code');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/account/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not verify that code.');
      router.push('/account');
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 420, paddingTop: 180, paddingBottom: 100 }}>
        <div className="booking-panel" style={{ padding: 40 }}>
          <p className="eyebrow">Your Account</p>
          <h1 style={{ fontSize: 28, marginTop: 8, marginBottom: 8 }}>
            {step === 'code' ? 'Enter your code' : mode === 'signin' ? 'Sign in' : 'Create an account'}
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--espresso-soft)', marginBottom: step === 'email' ? 20 : 28 }}>
            {step === 'code'
              ? `We sent a 6-digit code to ${email}.`
              : 'No password needed — we\u2019ll email you a one-time code to verify it\u2019s you.'}
          </p>

          {step === 'email' && (
            <div className="option-grid" style={{ marginBottom: 20 }}>
              <div
                className={`option-card ${mode === 'signin' ? 'selected' : ''}`}
                onClick={() => { setMode('signin'); setError(null); setInfo(null); }}
              >
                <h4>Sign in</h4>
                <p>Already have an account</p>
              </div>
              <div
                className={`option-card ${mode === 'signup' ? 'selected' : ''}`}
                onClick={() => { setMode('signup'); setError(null); setInfo(null); }}
              >
                <h4>Sign up</h4>
                <p>First time here</p>
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)' }}>
              {error}
            </div>
          )}
          {info && step === 'code' && (
            <div style={{ marginBottom: 16, fontSize: 13.5, padding: 12, borderRadius: 12, background: 'var(--champagne)' }}>
              {info}
            </div>
          )}

          {step === 'email' && mode === 'signin' && (
            <form onSubmit={handleRequestOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input
                type="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
                required
              />
              <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: 'center' }}>
                {loading ? 'Sending…' : 'Send code'}
              </button>
            </form>
          )}

          {step === 'email' && mode === 'signup' && (
            <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <input
                  type="text"
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="field-input"
                  required
                />
                <input
                  type="text"
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="field-input"
                  required
                />
              </div>
              <input
                type="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
                required
              />
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field-input"
              />
              <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: 'center' }}>
                {loading ? 'Creating account…' : 'Create account & send code'}
              </button>
            </form>
          )}

          {step === 'code' && (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="field-input"
                maxLength={6}
                required
              />
              <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent: 'center' }}>
                {loading ? 'Verifying…' : mode === 'signin' ? 'Sign in' : 'Verify & finish'}
              </button>
              <button
                type="button"
                onClick={() => { setStep('email'); setCode(''); setError(null); setInfo(null); }}
                className="btn-ghost"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}
              >
                Use a different email
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

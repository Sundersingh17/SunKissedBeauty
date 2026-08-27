'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CalendarPicker from '@/components/CalendarPicker';

type Service = { id: string; name: string; basePrice: string; description: string | null };
type Package = { id: string; name: string; type: string; price: string };

const TIME_SLOTS = ['9:00 AM', '10:30 AM', '12:00 PM', '1:30 PM', '3:00 PM', '4:30 PM', '6:00 PM', '7:30 PM'];
const STEP_LABELS = ['Service', 'Package', 'Date & Time', 'Details', 'Payment', 'Confirmed'];

function BookingFlow() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [services, setServices] = useState<Service[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const [serviceId, setServiceId] = useState<string | null>(searchParams.get('serviceId'));
  const [packageId, setPackageId] = useState<string | null>(searchParams.get('packageId'));
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  useEffect(() => {
    if (!date) { setTakenSlots([]); return; }
    let cancelled = false;
    setCheckingAvailability(true);
    fetch(`/api/bookings/availability?date=${date}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const taken: string[] = data.takenSlots ?? [];
        setTakenSlots(taken);
        setTime((current) => (current && taken.includes(current) ? '' : current));
      })
      .finally(() => { if (!cancelled) setCheckingAvailability(false); });
    return () => { cancelled = true; };
  }, [date]);

  useEffect(() => {
    async function load() {
      const [svcRes, pkgRes] = await Promise.all([fetch('/api/services'), fetch('/api/packages')]);
      const svcData = await svcRes.json();
      const pkgData = await pkgRes.json();
      setServices(svcData.services ?? []);
      setPackages(pkgData.packages ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const selectedService = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const selectedPackage = useMemo(() => packages.find((p) => p.id === packageId), [packages, packageId]);

  const total = selectedPackage ? Number(selectedPackage.price) : selectedService ? Number(selectedService.basePrice) : 0;

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; type: 'PERCENT' | 'FIXED'; value: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  const discountedTotal = appliedPromo
    ? Math.max(0, Math.round((appliedPromo.type === 'PERCENT' ? total - total * (appliedPromo.value / 100) : total - appliedPromo.value) * 100) / 100)
    : total;
  const [paymentOption, setPaymentOption] = useState<'DEPOSIT' | 'FULL'>('DEPOSIT');
  const amountDueBeforeGiftCard =
    paymentOption === 'FULL' ? discountedTotal : Math.round(discountedTotal * 0.3 * 100) / 100;

  const [giftCardInput, setGiftCardInput] = useState('');
  const [appliedGiftCard, setAppliedGiftCard] = useState<{ code: string; remainingBalance: number } | null>(null);
  const [giftCardError, setGiftCardError] = useState<string | null>(null);
  const [checkingGiftCard, setCheckingGiftCard] = useState(false);

  const giftCardAmountApplied = appliedGiftCard ? Math.min(appliedGiftCard.remainingBalance, amountDueBeforeGiftCard) : 0;
  const deposit = Math.round((amountDueBeforeGiftCard - giftCardAmountApplied) * 100) / 100;

  async function handleApplyGiftCard() {
    if (!giftCardInput.trim()) return;
    setCheckingGiftCard(true);
    setGiftCardError(null);
    try {
      const res = await fetch('/api/gift-cards/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: giftCardInput.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedGiftCard({ code: giftCardInput.trim().toUpperCase(), remainingBalance: data.remainingBalance });
      } else {
        setAppliedGiftCard(null);
        setGiftCardError(data.error || 'That gift card is not valid.');
      }
    } catch {
      setGiftCardError('Could not check that code — try again.');
    } finally {
      setCheckingGiftCard(false);
    }
  }

  async function handleApplyPromo() {
    if (!promoInput.trim()) return;
    setCheckingPromo(true);
    setPromoError(null);
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoInput.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedPromo({ code: promoInput.trim().toUpperCase(), type: data.type, value: data.value });
      } else {
        setAppliedPromo(null);
        setPromoError(data.error || 'That code is not valid.');
      }
    } catch {
      setPromoError('Could not check that code — try again.');
    } finally {
      setCheckingPromo(false);
    }
  }

  function handleSubmitDetails() {
    if (!firstName || !lastName || !email) {
      setError('Please fill in your first name, last name and email.');
      return;
    }
    setError(null);
    setStep(5);
  }

  // --- Account gate: booking (and payment) is only allowed for a signed-in customer.
  // `signedIn` is null while we're still checking, so the gate doesn't flash incorrectly.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authCode, setAuthCode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/account/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setSignedIn(!!data?.customer))
      .catch(() => setSignedIn(false));
  }, []);

  async function handleSendAuthCode() {
    if (!email.trim()) {
      setAuthError('Please go back and enter your email first.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      if (authTab === 'signin') {
        const res = await fetch('/api/account/request-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not send code.');
        setAuthInfo("If that email has an account, a 6-digit code is on its way — check your inbox.");
      } else {
        if (!firstName || !lastName) throw new Error('Please go back and fill in your first and last name first.');
        const res = await fetch('/api/account/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, firstName, lastName, phone, referralCode: referralCodeInput.trim() || undefined }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not create your account.');
        setAuthInfo('Account created — a 6-digit code has been sent to your email.');
      }
      setAuthOtpSent(true);
    } catch (e: any) {
      setAuthError(e.message || 'Something went wrong.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyAuthCode() {
    if (!authCode.trim()) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/account/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: authCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not verify that code.');
      setSignedIn(true);
      setAuthOtpSent(false);
      setAuthCode('');
      setAuthInfo(null);
    } catch (e: any) {
      setAuthError(e.message || 'Something went wrong.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleConfirm() {
    if (!serviceId || !date || !time) {
      setError('Missing service, date or time — please go back and complete every step.');
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId,
          packageId: packageId || null,
          bookingDate: date,
          startTime: time,
          notes,
          promoCode: appliedPromo?.code,
          giftCardCode: appliedGiftCard?.code,
          referralCode: referralCodeInput.trim() || undefined,
          paymentOption,
          customer: { firstName, lastName, email, phone },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create booking.');

      setBookingId(data.booking.id);

      // A gift card may have already fully covered what's due — the booking route
      // confirms it immediately in that case, with no Razorpay step needed at all.
      if (data.booking.paymentStatus === 'DEPOSIT_PAID' || data.booking.paymentStatus === 'PAID_IN_FULL') {
        window.location.href = `${(process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, '')}/booking/confirmed?bookingId=${data.booking.id}`;
        return;
      }

      const orderRes = await fetch('/api/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: data.booking.id }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        if (orderRes.status === 409) {
          window.location.href = `${(process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, '')}/booking/confirmed?bookingId=${data.booking.id}`;
          return;
        }
        throw new Error(orderData.error || 'Could not start payment.');
      }

      // Load the Razorpay checkout script if it isn't already on the page.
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
        description: paymentOption === 'FULL' ? 'Full payment' : 'Booking deposit',
        order_id: orderData.orderId,
        prefill: {
          name: orderData.customer.name,
          email: orderData.customer.email,
          contact: orderData.customer.phone,
        },
        // redirect:true + callback_url means Razorpay always confirms via a server-side
        // POST to our callback route, regardless of whether the payment method needed to
        // navigate away (UPI app switch, netbanking, mobile OTP pages) or stayed in-page
        // (most desktop card payments). This is the reliable path across devices — the
        // old client-side `handler` callback silently failed whenever the browser
        // navigated away, which is common on mobile.
        // Prefer an explicit NEXT_PUBLIC_APP_URL if set (needed while testing through
        // ngrok, since the tunnel can make window.location.origin/request headers
        // unreliable) — falls back to the browser's own origin otherwise.
        callback_url: `${(process.env.NEXT_PUBLIC_APP_URL || window.location.origin).replace(/\/+$/, '')}/api/razorpay/callback?bookingId=${data.booking.id}`,
        redirect: true,
        modal: {
          ondismiss: () => setSubmitting(false),
        },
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
      <main className="wrap" style={{ maxWidth: 900, paddingTop: 170, paddingBottom: 100 }}>
        <div className="booking-panel">
          {loading ? (
            <div>
              {[1, 2, 3].map((i) => <div key={i} className="skeleton-row" style={{ height: 60 }} />)}
            </div>
          ) : (
            <>
              <div className="steps-bar">
                {STEP_LABELS.map((label, i) => {
                  const n = i + 1;
                  return (
                    <div key={label} className={`step-node ${step === n ? 'active' : ''} ${step > n ? 'done' : ''}`}>
                      <div className="step-num">{String(n).padStart(2, '0')}</div>
                      <div className="step-label">{label}</div>
                    </div>
                  );
                })}
              </div>

              {error && (
                <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)' }}>
                  {error}
                </div>
              )}

              {step === 1 && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 26 }}>Choose a service</h3>
                  <div className="option-grid">
                    {services.map((s) => (
                      <div
                        key={s.id}
                        className={`option-card ${serviceId === s.id ? 'selected' : ''}`}
                        onClick={() => setServiceId(s.id)}
                      >
                        <h4>{s.name}</h4>
                        <p>{s.description}</p>
                        <div className="opt-price">From ₹{Number(s.basePrice).toFixed(0)}</div>
                      </div>
                    ))}
                  </div>
                  <div className="book-nav">
                    <span />
                    <button className="btn-next" disabled={!serviceId} onClick={() => setStep(2)}>Continue</button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 26 }}>Pick a package tier (optional)</h3>
                  <div className="option-grid">
                    <div className={`option-card ${!packageId ? 'selected' : ''}`} onClick={() => setPackageId(null)}>
                      <h4>No package</h4>
                      <p>Just the single service selected above</p>
                    </div>
                    {packages.map((p) => (
                      <div
                        key={p.id}
                        className={`option-card ${packageId === p.id ? 'selected' : ''}`}
                        onClick={() => setPackageId(p.id)}
                      >
                        <h4>{p.name}</h4>
                        <p>{p.type}</p>
                        <div className="opt-price">₹{Number(p.price).toFixed(0)}</div>
                      </div>
                    ))}
                  </div>
                  <div className="book-nav">
                    <button className="btn-back" onClick={() => setStep(1)}>Back</button>
                    <button className="btn-next" onClick={() => setStep(3)}>Continue</button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 26 }}>Select date &amp; time</h3>
                  <label className="field-label">Preferred date</label>
                  <CalendarPicker value={date} onChange={setDate} />
                  <label className="field-label" style={{ marginTop: 24, display: 'block' }}>
                    Available time slots {checkingAvailability && <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>· checking…</span>}
                  </label>
                  <div className="time-grid">
                    {TIME_SLOTS.map((t) => {
                      const isTaken = takenSlots.includes(t);
                      return (
                        <div
                          key={t}
                          className={`time-slot ${time === t ? 'selected' : ''} ${isTaken ? 'unavailable' : ''}`}
                          onClick={() => !isTaken && setTime(t)}
                          title={isTaken ? 'Already booked' : undefined}
                        >
                          {t}
                        </div>
                      );
                    })}
                  </div>
                  <div className="book-nav">
                    <button className="btn-back" onClick={() => setStep(2)}>Back</button>
                    <button className="btn-next" disabled={!date || !time} onClick={() => setStep(4)}>Continue</button>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 26 }}>Your details</h3>
                  <div className="option-grid" style={{ marginBottom: 16 }}>
                    <input className="field-input" placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                    <input className="field-input" placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    <input className="field-input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    <input className="field-input" type="tel" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <textarea
                    className="field-input"
                    placeholder="Special notes (optional)"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    style={{ marginBottom: 16 }}
                  />
                  <input
                    className="field-input"
                    placeholder="Referral code (optional — from a friend)"
                    value={referralCodeInput}
                    onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                  />
                  <div className="book-nav">
                    <button className="btn-back" onClick={() => setStep(3)}>Back</button>
                    <button className="btn-next" onClick={handleSubmitDetails}>Continue</button>
                  </div>
                </div>
              )}

              {step === 5 && signedIn === null && (
                <div>{[1, 2].map((i) => <div key={i} className="skeleton-row" style={{ height: 60 }} />)}</div>
              )}

              {step === 5 && signedIn === false && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 12 }}>Sign in or sign up to continue</h3>
                  <p style={{ fontSize: 14, color: 'var(--espresso-soft)', marginBottom: 24 }}>
                    You&apos;ll need to sign in or create an account before we can confirm and take payment for this appointment.
                  </p>

                  <div className="option-grid" style={{ marginBottom: 20 }}>
                    <div
                      className={`option-card ${authTab === 'signin' ? 'selected' : ''}`}
                      onClick={() => { setAuthTab('signin'); setAuthOtpSent(false); setAuthError(null); setAuthInfo(null); }}
                    >
                      <h4>Sign in</h4>
                      <p>Already booked with us before</p>
                    </div>
                    <div
                      className={`option-card ${authTab === 'signup' ? 'selected' : ''}`}
                      onClick={() => { setAuthTab('signup'); setAuthOtpSent(false); setAuthError(null); setAuthInfo(null); }}
                    >
                      <h4>Sign up</h4>
                      <p>First time booking with us</p>
                    </div>
                  </div>

                  {!authOtpSent ? (
                    <>
                      <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginBottom: 20 }}>
                        {authTab === 'signin'
                          ? `We'll email a 6-digit code to ${email || 'the email you entered'} to sign you in.`
                          : `We'll create your account as ${firstName || '—'} ${lastName || ''} and email a 6-digit code to ${email || 'the email you entered'} to verify it.`}
                      </p>
                      <div className="book-nav">
                        <button className="btn-back" onClick={() => setStep(4)}>Back</button>
                        <button className="btn-next" disabled={authLoading} onClick={handleSendAuthCode}>
                          {authLoading ? 'Sending…' : 'Send code'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ marginBottom: 20 }}>
                        <label className="field-label">6-digit code</label>
                        <input
                          className="field-input"
                          value={authCode}
                          onChange={(e) => setAuthCode(e.target.value)}
                          placeholder="123456"
                          maxLength={6}
                          inputMode="numeric"
                        />
                      </div>
                      <div className="book-nav">
                        <button className="btn-back" onClick={() => { setAuthOtpSent(false); setAuthError(null); }}>Back</button>
                        <button className="btn-next" disabled={authLoading || !authCode.trim()} onClick={handleVerifyAuthCode}>
                          {authLoading ? 'Verifying…' : 'Verify & continue'}
                        </button>
                      </div>
                    </>
                  )}
                  {authError && <p style={{ fontSize: 12.5, color: 'var(--plum)', marginTop: 16 }}>{authError}</p>}
                  {authInfo && <p style={{ fontSize: 12.5, color: 'var(--rosegold)', marginTop: 16, fontWeight: 700 }}>{authInfo}</p>}
                </div>
              )}

              {step === 5 && signedIn === true && (
                <div>
                  <h3 style={{ fontSize: 26, marginBottom: 26 }}>Deposit &amp; payment</h3>

                  <div style={{ marginBottom: 24 }}>
                    <label className="field-label">How would you like to pay?</label>
                    <div className="option-grid">
                      <div
                        className={`option-card ${paymentOption === 'DEPOSIT' ? 'selected' : ''}`}
                        onClick={() => setPaymentOption('DEPOSIT')}
                      >
                        <h4>Pay a deposit</h4>
                        <p>30% now, the rest at your appointment</p>
                        <div className="opt-price">₹{Math.round(discountedTotal * 0.3 * 100) / 100}</div>
                      </div>
                      <div
                        className={`option-card ${paymentOption === 'FULL' ? 'selected' : ''}`}
                        onClick={() => setPaymentOption('FULL')}
                      >
                        <h4>Pay in full</h4>
                        <p>Nothing more due on the day</p>
                        <div className="opt-price">₹{discountedTotal.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: 20 }}>
                    <label className="field-label">Promo code (optional)</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input
                        className="field-input"
                        placeholder="e.g. WELCOME10"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        disabled={!!appliedPromo}
                      />
                      {appliedPromo ? (
                        <button
                          className="btn-back"
                          onClick={() => { setAppliedPromo(null); setPromoInput(''); setPromoError(null); }}
                        >
                          Remove
                        </button>
                      ) : (
                        <button className="btn-next" onClick={handleApplyPromo} disabled={checkingPromo || !promoInput.trim()}>
                          {checkingPromo ? 'Checking…' : 'Apply'}
                        </button>
                      )}
                    </div>
                    {promoError && <p style={{ fontSize: 12.5, color: 'var(--plum)', marginTop: 6 }}>{promoError}</p>}
                    {appliedPromo && (
                      <p style={{ fontSize: 12.5, color: 'var(--rosegold)', marginTop: 6, fontWeight: 700 }}>
                        &quot;{appliedPromo.code}&quot; applied — {appliedPromo.type === 'PERCENT' ? `${appliedPromo.value}% off` : `₹${appliedPromo.value} off`}
                      </p>
                    )}
                  </div>

                  <div style={{ marginBottom: 20 }}>
                    <label className="field-label">Gift card code (optional)</label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input
                        className="field-input"
                        placeholder="e.g. GIFT-A1B2C3D4"
                        value={giftCardInput}
                        onChange={(e) => setGiftCardInput(e.target.value.toUpperCase())}
                        disabled={!!appliedGiftCard}
                      />
                      {appliedGiftCard ? (
                        <button className="btn-back" onClick={() => { setAppliedGiftCard(null); setGiftCardInput(''); setGiftCardError(null); }}>
                          Remove
                        </button>
                      ) : (
                        <button className="btn-next" onClick={handleApplyGiftCard} disabled={checkingGiftCard || !giftCardInput.trim()}>
                          {checkingGiftCard ? 'Checking…' : 'Apply'}
                        </button>
                      )}
                    </div>
                    {giftCardError && <p style={{ fontSize: 12.5, color: 'var(--plum)', marginTop: 6 }}>{giftCardError}</p>}
                    {appliedGiftCard && (
                      <p style={{ fontSize: 12.5, color: 'var(--rosegold)', marginTop: 6, fontWeight: 700 }}>
                        &quot;{appliedGiftCard.code}&quot; applied — balance: ₹{appliedGiftCard.remainingBalance.toFixed(2)}
                      </p>
                    )}
                  </div>

                  <div className="pay-summary">
                    <div className="pay-row">
                      <span>{selectedService?.name}{selectedPackage ? ` — ${selectedPackage.name}` : ''}</span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                    {appliedPromo && (
                      <div className="pay-row"><span>Discount ({appliedPromo.code})</span><span>−₹{(total - discountedTotal).toFixed(2)}</span></div>
                    )}
                    {appliedGiftCard && giftCardAmountApplied > 0 && (
                      <div className="pay-row"><span>Gift card ({appliedGiftCard.code})</span><span>−₹{giftCardAmountApplied.toFixed(2)}</span></div>
                    )}
                    <div className="pay-row"><span>{date} at {time}</span><span /></div>
                    <div className="pay-row total"><span>{paymentOption === 'FULL' ? 'Total due today' : 'Deposit due today (30%)'}</span><span>₹{deposit.toFixed(2)}</span></div>
                  </div>
                  <p style={{ fontSize: 14, color: 'var(--espresso-soft)', marginBottom: 24 }}>
                    {deposit > 0
                      ? `A secure Razorpay checkout window will open to pay ${paymentOption === 'FULL' ? 'in full' : 'the deposit'} and confirm your appointment.`
                      : `Your gift card fully covers this ${paymentOption === 'FULL' ? 'payment' : 'deposit'} — no payment needed, your appointment will be confirmed immediately.`}
                  </p>
                  <div className="book-nav">
                    <button className="btn-back" onClick={() => setStep(4)}>Back</button>
                    <button className="btn-next" disabled={submitting} onClick={handleConfirm}>
                      {submitting ? 'Redirecting…' : 'Confirm & Pay Deposit'}
                    </button>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <h3 style={{ fontSize: 26, marginBottom: 12 }}>You&apos;re all booked!</h3>
                  <div className="confirm-card">
                    <div className="confirm-row"><span>Booking reference</span><strong>{bookingId}</strong></div>
                    <div className="confirm-row"><span>Confirmation sent to</span><strong>{email}</strong></div>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: 16 }}>
                    Need to reschedule or cancel later? Save your booking reference above — you can manage your
                    appointment anytime at <Link href="/manage-booking" style={{ textDecoration: 'underline' }}>sunkissedbeauty.studio/manage-booking</Link>.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={null}>
      <BookingFlow />
    </Suspense>
  );
}

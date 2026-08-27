'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ConfirmDialog from '@/components/ConfirmDialog';
import CalendarPicker from '@/components/CalendarPicker';

type Booking = {
  id: string;
  service: string;
  package: string | null;
  bookingDate: string;
  startTime: string;
  status: string;
  paymentStatus: string;
  depositAmount: string;
  referralCode: string;
};

const TIME_SLOTS = ['9:00 AM', '10:30 AM', '12:00 PM', '1:30 PM', '3:00 PM', '4:30 PM', '6:00 PM', '7:30 PM'];

export default function ManageBookingPage() {
  const [bookingId, setBookingId] = useState('');
  const [email, setEmail] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelResult, setCancelResult] = useState<{ refundEligible: boolean } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const [reschedOpen, setReschedOpen] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [reschedSubmitting, setReschedSubmitting] = useState(false);
  const [reschedError, setReschedError] = useState<string | null>(null);
  const [reschedSuccess, setReschedSuccess] = useState(false);

  useEffect(() => {
    if (!newDate) { setTakenSlots([]); return; }
    let cancelled = false;
    fetch(`/api/bookings/availability?date=${newDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const taken: string[] = data.takenSlots ?? [];
        setTakenSlots(taken);
        setNewTime((current) => (current && taken.includes(current) ? '' : current));
      });
    return () => { cancelled = true; };
  }, [newDate]);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBooking(null);
    setCancelResult(null);
    setReschedOpen(false);
    setReschedSuccess(false);
    setLoading(true);
    try {
      const res = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: bookingId.trim(), email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not find that booking.');
      setBooking(data.booking);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    setConfirmOpen(false);
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not cancel this booking.');
      setBooking({ ...booking, status: 'CANCELLED' });
      setCancelResult({ refundEligible: data.refundEligible });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCancelling(false);
    }
  }

  async function handleReschedule() {
    if (!booking || !newDate || !newTime) return;
    setReschedSubmitting(true);
    setReschedError(null);
    try {
      const res = await fetch('/api/bookings/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, email, newDate, newTime }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reschedule this booking.');
      setBooking({ ...booking, bookingDate: data.booking.bookingDate, startTime: data.booking.startTime });
      setReschedOpen(false);
      setReschedSuccess(true);
    } catch (e: any) {
      setReschedError(e.message);
    } finally {
      setReschedSubmitting(false);
    }
  }

  function copyReferralCode() {
    if (!booking) return;
    navigator.clipboard.writeText(booking.referralCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const canModify = booking && booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED';

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 640, paddingTop: 170, paddingBottom: 100 }}>
        <p className="eyebrow">Manage Your Booking</p>
        <h1 style={{ fontSize: 36, marginTop: 8, marginBottom: 16 }}>Look up, reschedule, or cancel an appointment</h1>
        <p style={{ color: 'var(--espresso-soft)', marginBottom: 32 }}>
          Enter the booking reference from your confirmation email, along with the email address you booked with.
        </p>

        <form onSubmit={handleLookup} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
          <div>
            <label className="field-label">Booking reference</label>
            <input className="field-input" value={bookingId} onChange={(e) => setBookingId(e.target.value)} placeholder="e.g. clx1a2b3c4d5e6f7g8h9" required />
          </div>
          <div>
            <label className="field-label">Email used at booking</label>
            <input className="field-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary" style={{ alignSelf: 'flex-start' }}>
            {loading ? 'Looking up…' : 'Find my booking'}
          </button>
        </form>

        {error && (
          <div style={{ marginBottom: 24, fontSize: 14, padding: 16, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)' }}>
            {error}
          </div>
        )}

        {booking && (
          <>
            {/* Booking details — read-only rows, uses the .confirm-row class */}
            <div className="confirm-card" style={{ maxWidth: 'none', margin: 0 }}>
              <div className="confirm-row"><span>Service</span><strong>{booking.service}{booking.package ? ` — ${booking.package}` : ''}</strong></div>
              <div className="confirm-row"><span>Date &amp; time</span><strong>{new Date(booking.bookingDate).toLocaleDateString()} · {booking.startTime}</strong></div>
              <div className="confirm-row"><span>Status</span><strong>{booking.status}</strong></div>
              <div className="confirm-row"><span>Payment</span><strong>{booking.paymentStatus}</strong></div>
              <div className="confirm-row"><span>Deposit</span><strong>₹{Number(booking.depositAmount).toFixed(2)}</strong></div>
            </div>

            {/* Referral box — its own card, not nested inside confirm-card */}
            <div className="referral-box">
              <p className="eyebrow">Refer a Friend</p>
              <p style={{ fontSize: 13.5, marginTop: 8, opacity: 0.85 }}>
                Share your code — when a friend books their first appointment using it, you get 10% off yours.
              </p>
              <div className="referral-code-row">
                <span className="referral-code-pill">{booking.referralCode}</span>
                <button className="referral-copy-btn" onClick={copyReferralCode}>
                  {copied ? 'Copied!' : 'Copy code'}
                </button>
              </div>
            </div>

            {/* Result messages */}
            {reschedSuccess && (
              <p style={{ fontSize: 13.5, color: 'var(--rosegold)', fontWeight: 700, marginTop: 20 }}>
                Your appointment has been moved — see the updated date &amp; time above.
              </p>
            )}
            {cancelResult && (
              <p style={{ fontSize: 13.5, color: 'var(--espresso-soft)', marginTop: 20 }}>
                {cancelResult.refundEligible ? (
                  <>Your booking has been cancelled. Since this was more than 48 hours before your appointment, your
                  deposit is eligible for a refund — the studio will process it shortly. See our{' '}
                  <a href="/refund-policy" style={{ textDecoration: 'underline' }}>Refund Policy</a> for details.</>
                ) : (
                  <>Your booking has been cancelled. Per our{' '}
                  <a href="/refund-policy" style={{ textDecoration: 'underline' }}>Refund Policy</a>, cancellations
                  within 48 hours of the appointment are not eligible for a deposit refund.</>
                )}
              </p>
            )}

            {/* Reschedule / cancel — its own separate card */}
            {canModify && !cancelResult && (
              <div className="booking-panel" style={{ maxWidth: 'none', marginTop: 24, padding: 32 }}>
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                  <button className="btn-ghost" onClick={() => setReschedOpen(!reschedOpen)}>
                    {reschedOpen ? 'Cancel reschedule' : 'Reschedule this appointment'}
                  </button>
                  <button className="btn-back" onClick={() => setConfirmOpen(true)} disabled={cancelling} style={{ color: 'var(--plum)' }}>
                    {cancelling ? 'Cancelling…' : 'Cancel this appointment'}
                  </button>
                </div>

                {reschedOpen && (
                  <div style={{ marginTop: 24 }}>
                    <label className="field-label">New date</label>
                    <CalendarPicker value={newDate} onChange={setNewDate} />
                    <label className="field-label" style={{ marginTop: 20, display: 'block' }}>New time</label>
                    <div className="time-grid">
                      {TIME_SLOTS.map((t) => {
                        const isTaken = takenSlots.includes(t);
                        return (
                          <div
                            key={t}
                            className={`time-slot ${newTime === t ? 'selected' : ''} ${isTaken ? 'unavailable' : ''}`}
                            onClick={() => !isTaken && setNewTime(t)}
                            title={isTaken ? 'Already booked' : undefined}
                          >
                            {t}
                          </div>
                        );
                      })}
                    </div>
                    {reschedError && <p style={{ fontSize: 12.5, color: 'var(--plum)', marginTop: 10 }}>{reschedError}</p>}
                    <button
                      className="btn-next"
                      style={{ marginTop: 20 }}
                      disabled={!newDate || !newTime || reschedSubmitting}
                      onClick={handleReschedule}
                    >
                      {reschedSubmitting ? 'Saving…' : 'Confirm new time'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this appointment?"
        message="This can't be undone from here — you'd need to book again."
        confirmLabel="Cancel appointment"
        danger
        onConfirm={handleCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}

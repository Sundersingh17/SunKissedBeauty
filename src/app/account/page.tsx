'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ConfirmDialog from '@/components/ConfirmDialog';
import CalendarPicker from '@/components/CalendarPicker';
import Link from 'next/link';

type Customer = { id: string; firstName: string; lastName: string; email: string; phone: string | null; referralCode: string; loyaltyPoints: number };
type BookingRow = {
  id: string; service: string; package: string | null; bookingDate: string; startTime: string;
  status: string; paymentStatus: string; totalAmount: string; depositAmount: string;
  reviewSubmitted: boolean;
  payments: { amount: string; currency: string; createdAt: string; provider: string }[];
};
type FavoriteRow = { id: string; name: string; basePrice: string; isFavorite: boolean };

const TIME_SLOTS = ['9:00 AM', '10:30 AM', '12:00 PM', '1:30 PM', '3:00 PM', '4:30 PM', '6:00 PM', '7:30 PM'];
const TABS = ['Upcoming', 'History', 'Favorites', 'Points & Offers', 'Profile'] as const;

export default function AccountPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<typeof TABS[number]>('Upcoming');

  const [upcoming, setUpcoming] = useState<BookingRow[]>([]);
  const [history, setHistory] = useState<BookingRow[]>([]);
  const [favorites, setFavorites] = useState<FavoriteRow[]>([]);

  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [profileSaved, setProfileSaved] = useState(false);

  const [redeemPoints, setRedeemPoints] = useState(100);
  const [redeemResult, setRedeemResult] = useState<{ code: string; discountValue: number } | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [reschedTarget, setReschedTarget] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/account/me')
      .then((res) => {
        if (res.status === 401) { router.push('/account/login'); return null; }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setCustomer(data.customer);
        setProfileForm({ firstName: data.customer.firstName, lastName: data.customer.lastName, phone: data.customer.phone ?? '' });
        setLoading(false);
      });
  }, [router]);

  useEffect(() => {
    if (!customer) return;
    fetch('/api/account/bookings').then((res) => res.json()).then((data) => {
      setUpcoming(data.upcoming ?? []);
      setHistory(data.history ?? []);
    });
    fetch('/api/account/favorites').then((res) => res.json()).then((data) => setFavorites(data.services ?? []));
  }, [customer]);

  useEffect(() => {
    if (!newDate) { setTakenSlots([]); return; }
    let cancelled = false;
    fetch(`/api/bookings/availability?date=${newDate}`).then((res) => res.json()).then((data) => {
      if (cancelled) return;
      const taken: string[] = data.takenSlots ?? [];
      setTakenSlots(taken);
      setNewTime((cur) => (cur && taken.includes(cur) ? '' : cur));
    });
    return () => { cancelled = true; };
  }, [newDate]);

  async function refreshBookings() {
    const res = await fetch('/api/account/bookings');
    const data = await res.json();
    setUpcoming(data.upcoming ?? []);
    setHistory(data.history ?? []);
  }

  async function handleCancel() {
    if (!cancelTarget) return;
    setActionError(null);
    const res = await fetch(`/api/account/bookings/${cancelTarget}/cancel`, { method: 'POST' });
    const data = await res.json();
    setCancelTarget(null);
    if (!res.ok) { setActionError(data.error); return; }
    refreshBookings();
  }

  async function handleReschedule() {
    if (!reschedTarget || !newDate || !newTime) return;
    setActionError(null);
    const res = await fetch(`/api/account/bookings/${reschedTarget}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newDate, newTime }),
    });
    const data = await res.json();
    if (!res.ok) { setActionError(data.error); return; }
    setReschedTarget(null);
    setNewDate('');
    setNewTime('');
    refreshBookings();
  }

  async function toggleFavorite(serviceId: string) {
    const res = await fetch('/api/account/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceId }),
    });
    const data = await res.json();
    setFavorites((prev) => prev.map((f) => (f.id === serviceId ? { ...f, isFavorite: data.isFavorite } : f)));
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profileForm),
    });
    if (res.ok) { setProfileSaved(true); setTimeout(() => setProfileSaved(false), 2000); }
  }

  async function handleRedeem() {
    setRedeemError(null);
    setRedeemResult(null);
    const res = await fetch('/api/account/points/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points: redeemPoints }),
    });
    const data = await res.json();
    if (!res.ok) { setRedeemError(data.error); return; }
    setRedeemResult({ code: data.code, discountValue: data.discountValue });
    setCustomer((c) => (c ? { ...c, loyaltyPoints: data.remainingPoints } : c));
  }

  async function handleLogout() {
    await fetch('/api/account/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  if (loading) {
    return (
      <>
        <Header />
        <main className="wrap" style={{ paddingTop: 170, paddingBottom: 100, textAlign: 'center' }}>Loading your account…</main>
        <Footer />
      </>
    );
  }
  if (!customer) return null;

  return (
    <>
      <Header />
      <main className="wrap" style={{ maxWidth: 820, paddingTop: 150, paddingBottom: 100 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
          <div>
            <p className="eyebrow">Your Account</p>
            <h1 style={{ fontSize: 32, marginTop: 8 }}>Hi, {customer.firstName}</h1>
          </div>
          <button onClick={handleLogout} className="btn-ghost" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>Sign out</button>
        </div>

        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', marginBottom: 32, borderBottom: '1px solid var(--line)', paddingBottom: 16 }}>
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', fontSize: 13.5, fontWeight: 700,
                color: tab === t ? 'var(--espresso)' : 'var(--espresso-soft)',
                borderBottom: tab === t ? '2px solid var(--rosegold)' : '2px solid transparent', paddingBottom: 4,
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {actionError && (
          <div style={{ marginBottom: 20, fontSize: 14, padding: 14, borderRadius: 12, background: 'var(--blush)', color: 'var(--plum)' }}>{actionError}</div>
        )}

        {tab === 'Upcoming' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {upcoming.length === 0 && <p style={{ color: 'var(--espresso-soft)' }}>No upcoming appointments.</p>}
            {upcoming.map((b) => (
              <div key={b.id} className="confirm-card" style={{ maxWidth: 'none', margin: 0 }}>
                <div className="confirm-row"><span>Booking reference</span><strong>{b.id}</strong></div>
                <div className="confirm-row"><span>Service</span><strong>{b.service}{b.package ? ` — ${b.package}` : ''}</strong></div>
                <div className="confirm-row"><span>Date &amp; time</span><strong>{new Date(b.bookingDate).toLocaleDateString()} · {b.startTime}</strong></div>
                <div className="confirm-row"><span>Status</span><strong>{b.status}</strong></div>
                <div className="confirm-row"><span>Payment</span><strong>{b.paymentStatus}</strong></div>
                <div style={{ display: 'flex', gap: 16, marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--line)', flexWrap: 'wrap' }}>
                  <button className="btn-ghost" onClick={() => { setReschedTarget(reschedTarget === b.id ? null : b.id); setNewDate(''); setNewTime(''); }}>
                    {reschedTarget === b.id ? 'Cancel reschedule' : 'Reschedule'}
                  </button>
                  <button className="btn-back" style={{ color: 'var(--plum)' }} onClick={() => setCancelTarget(b.id)}>Cancel booking</button>
                </div>
                {reschedTarget === b.id && (
                  <div style={{ marginTop: 20 }}>
                    <label className="field-label">New date</label>
                    <CalendarPicker value={newDate} onChange={setNewDate} />
                    <label className="field-label" style={{ marginTop: 20, display: 'block' }}>New time</label>
                    <div className="time-grid">
                      {TIME_SLOTS.map((t) => {
                        const isTaken = takenSlots.includes(t);
                        return (
                          <div key={t} className={`time-slot ${newTime === t ? 'selected' : ''} ${isTaken ? 'unavailable' : ''}`} onClick={() => !isTaken && setNewTime(t)}>
                            {t}
                          </div>
                        );
                      })}
                    </div>
                    <button className="btn-next" style={{ marginTop: 20 }} disabled={!newDate || !newTime} onClick={handleReschedule}>Confirm new time</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'History' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {history.length === 0 && <p style={{ color: 'var(--espresso-soft)' }}>No past appointments yet.</p>}
            {history.map((b) => (
              <div key={b.id} className="confirm-card" style={{ maxWidth: 'none', margin: 0 }}>
                <div className="confirm-row"><span>Booking reference</span><strong>{b.id}</strong></div>
                <div className="confirm-row"><span>Service</span><strong>{b.service}{b.package ? ` — ${b.package}` : ''}</strong></div>
                <div className="confirm-row"><span>Date &amp; time</span><strong>{new Date(b.bookingDate).toLocaleDateString()} · {b.startTime}</strong></div>
                <div className="confirm-row"><span>Status</span><strong>{b.status}</strong></div>
                {b.status !== 'CANCELLED' && (
                  <div style={{ marginTop: 12 }}>
                    {b.reviewSubmitted ? (
                      <p style={{ fontSize: 12.5, color: 'var(--espresso-soft)' }}>Thanks for your review! 💛</p>
                    ) : (
                      <Link href={`/review/${b.id}`} style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--rosegold)' }}>
                        Leave a review →
                      </Link>
                    )}
                  </div>
                )}
                {b.payments.length > 0 && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
                    <p style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, color: 'var(--espresso-soft)', marginBottom: 6 }}>Receipt</p>
                    {b.payments.map((p, i) => (
                      <div key={i} className="confirm-row"><span>{new Date(p.createdAt).toLocaleDateString()} via {p.provider}</span><strong>₹{Number(p.amount).toFixed(2)}</strong></div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'Favorites' && (
          <div className="service-grid">
            {favorites.map((f) => (
              <div key={f.id} className="service-card" style={{ position: 'relative' }}>
                <h3>{f.name}</h3>
                <div className="price-tag">From ₹{Number(f.basePrice).toFixed(0)}</div>
                <button
                  onClick={() => toggleFavorite(f.id)}
                  style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: f.isFavorite ? 'var(--rosegold)' : 'var(--line)' }}
                >
                  {f.isFavorite ? '♥' : '♡'}
                </button>
              </div>
            ))}
            {favorites.length === 0 && <p style={{ color: 'var(--espresso-soft)' }}>No services found.</p>}
          </div>
        )}

        {tab === 'Points & Offers' && (
          <div>
            <div className="referral-box" style={{ marginTop: 0 }}>
              <p className="eyebrow">Loyalty Points</p>
              <p style={{ fontSize: 28, fontFamily: 'var(--font-fraunces)', marginTop: 8 }}>{customer.loyaltyPoints} pts</p>
              <p style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>Earn 1 point per ₹100 spent. 100 points = ₹50 off a future booking.</p>
              <div style={{ display: 'flex', gap: 10, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(Number(e.target.value))}
                  className="field-input"
                  style={{ width: 140 }}
                />
                <button className="referral-copy-btn" onClick={handleRedeem}>Redeem for a coupon</button>
              </div>
              {redeemError && <p style={{ fontSize: 12.5, color: 'var(--blush)', marginTop: 10 }}>{redeemError}</p>}
              {redeemResult && (
                <p style={{ fontSize: 13, marginTop: 10 }}>
                  Coupon created: <strong>{redeemResult.code}</strong> — ₹{redeemResult.discountValue} off. Use it at checkout on any booking.
                </p>
              )}
            </div>

            <div style={{ marginTop: 24 }}>
              <p className="eyebrow">Your Referral Code</p>
              <div className="confirm-card" style={{ maxWidth: 'none', margin: '12px 0 0' }}>
                <div className="confirm-row"><span>Code</span><strong>{customer.referralCode}</strong></div>
                <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: 10 }}>
                  Share this — when a friend books their first appointment using it, you get 10% off yours.
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'Profile' && (
          <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 420 }}>
            <div className="option-grid">
              <input className="field-input" placeholder="First name" value={profileForm.firstName} onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })} />
              <input className="field-input" placeholder="Last name" value={profileForm.lastName} onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })} />
            </div>
            <input className="field-input" value={customer.email} disabled style={{ opacity: 0.6 }} />
            <input className="field-input" placeholder="Phone" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            <button type="submit" className="btn-primary" style={{ alignSelf: 'flex-start' }}>{profileSaved ? 'Saved!' : 'Save changes'}</button>
          </form>
        )}
      </main>
      <Footer />
      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this appointment?"
        message="This can't be undone from here — you'd need to book again."
        confirmLabel="Cancel appointment"
        danger
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </>
  );
}

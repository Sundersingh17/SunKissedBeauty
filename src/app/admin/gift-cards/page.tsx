'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';

type GiftCard = {
  id: string;
  code: string;
  initialBalance: string;
  remainingBalance: string;
  purchaserName: string;
  purchaserEmail: string;
  recipientEmail: string | null;
  isActive: boolean;
  createdAt: string;
};

export default function AdminGiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/gift-cards');
    if (res.status === 401) { setForbidden(true); setLoading(false); return; }
    const data = await res.json();
    setCards(data.giftCards ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function toggleActive(card: GiftCard) {
    await fetch(`/api/admin/gift-cards/${card.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !card.isActive }),
    });
    load();
  }

  if (forbidden) {
    return (
      <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
        <AdminHeader />
        <p style={{ color: 'var(--espresso-soft)' }}>Only admins can view gift cards.</p>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Gift Cards</h1>

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Code</th><th>Purchaser</th><th>Recipient</th><th>Balance</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {cards.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.code}</td>
                <td>{c.purchaserName} ({c.purchaserEmail})</td>
                <td>{c.recipientEmail || '—'}</td>
                <td>₹{Number(c.remainingBalance).toFixed(0)} / ₹{Number(c.initialBalance).toFixed(0)}</td>
                <td>{c.isActive ? 'Yes' : 'No'}</td>
                <td>
                  <button className="btn-ghost" onClick={() => toggleActive(c)}>
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {cards.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>No gift cards issued yet.</td></tr>}
          </tbody>
        </table>
      )}
    </main>
  );
}

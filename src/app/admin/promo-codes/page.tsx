'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type PromoCode = {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: string;
  isActive: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
};

const emptyForm = { code: '', type: 'PERCENT' as const, value: 10, expiresAt: '', maxUses: '' };

export default function AdminPromoCodesPage() {
  const [codes, setCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/promo-codes');
    const data = await res.json();
    setCodes(data.promoCodes ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/promo-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not create promo code.'); return; }
    setForm(emptyForm);
    load();
  }

  async function toggleActive(c: PromoCode) {
    await fetch(`/api/admin/promo-codes/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load();
  }

  async function remove() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/promo-codes/${confirmTarget}`, { method: 'DELETE' });
    setConfirmTarget(null);
    load();
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Promo Codes</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input
          className="field-input"
          placeholder="Code (e.g. WELCOME10)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          required
        />
        <select className="field-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="PERCENT">Percent off</option>
          <option value="FIXED">Flat ₹ off</option>
        </select>
        <input
          className="field-input"
          type="number"
          step="0.01"
          placeholder={form.type === 'PERCENT' ? 'Percent (e.g. 10)' : 'Amount in ₹'}
          value={form.value}
          onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
        />
        <input
          className="field-input"
          type="number"
          placeholder="Max uses (optional)"
          value={form.maxUses}
          onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
        />
        <div>
          <label className="field-label">Expires (optional)</label>
          <input className="field-input" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
        </div>
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Code</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {codes.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.code}</td>
                <td>{c.type === 'PERCENT' ? `${Number(c.value)}%` : `₹${Number(c.value)}`}</td>
                <td>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                <td>{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '—'}</td>
                <td>{c.isActive ? 'Yes' : 'No'}</td>
                <td>
                  <button className="btn-ghost" onClick={() => toggleActive(c)} style={{ marginRight: 12 }}>
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button className="btn-back" onClick={() => setConfirmTarget(c.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {codes.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>No promo codes yet.</td></tr>}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete this promo code?"
        message="This can't be undone. Bookings that already used it keep their discount on record."
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

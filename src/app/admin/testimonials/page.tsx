'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type Testimonial = {
  id: string;
  customerName: string;
  quote: string;
  rating: number;
  approved: boolean;
  imageUrl: string | null;
};

const emptyForm = { customerName: '', quote: '', rating: 5, approved: true, imageUrl: '' };

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/testimonials');
    const data = await res.json();
    setTestimonials(data.testimonials ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/testimonials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not add testimonial.'); return; }
    setForm(emptyForm);
    load();
  }

  async function toggleApproved(t: Testimonial) {
    await fetch(`/api/admin/testimonials/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved: !t.approved }),
    });
    load();
  }

  async function remove() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/testimonials/${confirmTarget}`, { method: 'DELETE' });
    setConfirmTarget(null);
    load();
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Manage Testimonials</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input className="field-input" placeholder="Customer name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required />
        <select className="field-input" value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
        </select>
        <textarea className="field-input" placeholder="Quote" value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} style={{ gridColumn: '1 / -1' }} required />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={form.approved} onChange={(e) => setForm({ ...form, approved: e.target.checked })} />
          Show on homepage
        </label>
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Testimonial</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Customer</th><th>Quote</th><th>Rating</th><th>Shown</th><th></th></tr></thead>
          <tbody>
            {testimonials.map((t) => (
              <tr key={t.id}>
                <td>{t.customerName}</td>
                <td style={{ maxWidth: 320 }}>{t.quote}</td>
                <td>{'★'.repeat(t.rating)}</td>
                <td>{t.approved ? 'Yes' : 'No'}</td>
                <td>
                  <button className="btn-ghost" onClick={() => toggleApproved(t)} style={{ marginRight: 12 }}>
                    {t.approved ? 'Hide' : 'Show'}
                  </button>
                  <button className="btn-back" onClick={() => setConfirmTarget(t.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {testimonials.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24 }}>No testimonials yet.</td></tr>}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete this testimonial?"
        message="This can't be undone."
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

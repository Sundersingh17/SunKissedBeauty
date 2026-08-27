'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  basePrice: string;
  category: string | null;
  isActive: boolean;
};

const emptyForm = { name: '', description: '', durationMinutes: 60, basePrice: 0, category: '' };

export default function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/services');
    const data = await res.json();
    setServices(data.services ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not create service.'); return; }
    setForm(emptyForm);
    load();
  }

  function startEdit(s: Service) {
    setEditingId(s.id);
    setEditForm({ name: s.name, description: s.description ?? '', durationMinutes: s.durationMinutes, basePrice: s.basePrice, category: s.category ?? '', isActive: s.isActive });
  }

  async function saveEdit(id: string) {
    const res = await fetch(`/api/admin/services/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (res.ok) { setEditingId(null); load(); }
  }

  async function deactivate() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/services/${confirmTarget}`, { method: 'DELETE' });
    setConfirmTarget(null);
    load();
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Manage Services</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input className="field-input" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="field-input" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <input className="field-input" type="number" placeholder="Duration (min)" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
        <input className="field-input" type="number" step="0.01" placeholder="Base price (₹)" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })} />
        <textarea className="field-input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ gridColumn: '1 / -1' }} />
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Service</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Category</th><th>Duration</th><th>Price</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id}>
                {editingId === s.id ? (
                  <>
                    <td><input className="field-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></td>
                    <td><input className="field-input" value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} /></td>
                    <td><input className="field-input" type="number" value={editForm.durationMinutes} onChange={(e) => setEditForm({ ...editForm, durationMinutes: Number(e.target.value) })} /></td>
                    <td><input className="field-input" type="number" step="0.01" value={editForm.basePrice} onChange={(e) => setEditForm({ ...editForm, basePrice: Number(e.target.value) })} /></td>
                    <td>
                      <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} />
                    </td>
                    <td>
                      <button className="btn-ghost" onClick={() => saveEdit(s.id)} style={{ marginRight: 12 }}>Save</button>
                      <button className="btn-back" onClick={() => setEditingId(null)}>Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td>{s.name}</td>
                    <td>{s.category}</td>
                    <td>{s.durationMinutes} min</td>
                    <td>₹{Number(s.basePrice).toFixed(0)}</td>
                    <td>{s.isActive ? 'Yes' : 'No'}</td>
                    <td>
                      <button className="btn-ghost" onClick={() => startEdit(s)} style={{ marginRight: 12 }}>Edit</button>
                      <button className="btn-back" onClick={() => setConfirmTarget(s.id)}>Deactivate</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {services.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>No services yet.</td></tr>}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Deactivate this service?"
        message="It will be hidden from the public site but kept in past booking records."
        confirmLabel="Deactivate"
        danger
        onConfirm={deactivate}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

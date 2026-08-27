'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type Package = {
  id: string;
  name: string;
  type: 'SILVER' | 'GOLD' | 'PLATINUM';
  description: string | null;
  price: string;
  featured: boolean;
  isActive: boolean;
};

const emptyForm = { name: '', type: 'SILVER' as const, description: '', price: 0, featured: false };

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/packages');
    const data = await res.json();
    setPackages(data.packages ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not create package.'); return; }
    setForm(emptyForm);
    load();
  }

  function startEdit(p: Package) {
    setEditingId(p.id);
    setEditForm({ name: p.name, type: p.type, description: p.description ?? '', price: p.price, featured: p.featured, isActive: p.isActive });
  }

  async function saveEdit(id: string) {
    const res = await fetch(`/api/admin/packages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    });
    if (res.ok) { setEditingId(null); load(); }
  }

  async function deactivate() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/packages/${confirmTarget}`, { method: 'DELETE' });
    setConfirmTarget(null);
    load();
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Manage Packages</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input className="field-input" placeholder="Name (e.g. The Essentials)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <select className="field-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="SILVER">Silver</option>
          <option value="GOLD">Gold</option>
          <option value="PLATINUM">Platinum</option>
        </select>
        <input className="field-input" type="number" step="0.01" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
          Featured (&quot;Most Booked&quot; badge)
        </label>
        <textarea className="field-input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ gridColumn: '1 / -1' }} />
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Package</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2, 3].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Tier</th><th>Price</th><th>Featured</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {packages.map((p) => (
              <tr key={p.id}>
                {editingId === p.id ? (
                  <>
                    <td><input className="field-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></td>
                    <td>
                      <select className="field-input" value={editForm.type} onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}>
                        <option value="SILVER">Silver</option>
                        <option value="GOLD">Gold</option>
                        <option value="PLATINUM">Platinum</option>
                      </select>
                    </td>
                    <td><input className="field-input" type="number" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })} /></td>
                    <td><input type="checkbox" checked={editForm.featured} onChange={(e) => setEditForm({ ...editForm, featured: e.target.checked })} /></td>
                    <td><input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} /></td>
                    <td>
                      <button className="btn-ghost" onClick={() => saveEdit(p.id)} style={{ marginRight: 12 }}>Save</button>
                      <button className="btn-back" onClick={() => setEditingId(null)}>Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td>{p.name}</td>
                    <td>{p.type}</td>
                    <td>₹{Number(p.price).toFixed(0)}</td>
                    <td>{p.featured ? 'Yes' : 'No'}</td>
                    <td>{p.isActive ? 'Yes' : 'No'}</td>
                    <td>
                      <button className="btn-ghost" onClick={() => startEdit(p)} style={{ marginRight: 12 }}>Edit</button>
                      <button className="btn-back" onClick={() => setConfirmTarget(p.id)}>Deactivate</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {packages.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 24 }}>No packages yet.</td></tr>}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Deactivate this package?"
        message="It will be hidden from the public site."
        confirmLabel="Deactivate"
        danger
        onConfirm={deactivate}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

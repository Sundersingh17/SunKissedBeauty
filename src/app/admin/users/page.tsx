'use client';

import { useEffect, useState } from 'react';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'STAFF';
  createdAt: string;
};

const emptyForm = { name: '', email: '', password: '', role: 'STAFF' as const };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/users');
    if (res.status === 401) { setForbidden(true); setLoading(false); return; }
    const data = await res.json();
    setUsers(data.users ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not create user.'); return; }
    setForm(emptyForm);
    load();
  }

  async function changeRole(user: StaffUser) {
    const newRole = user.role === 'ADMIN' ? 'STAFF' : 'ADMIN';
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not update role.'); return; }
    load();
  }

  async function remove() {
    if (!confirmTarget) return;
    const res = await fetch(`/api/admin/users/${confirmTarget}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not delete user.'); }
    setConfirmTarget(null);
    load();
  }

  if (forbidden) {
    return (
      <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
        <AdminHeader />
        <p style={{ color: 'var(--espresso-soft)' }}>Only admins can manage staff accounts.</p>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Staff Accounts</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input className="field-input" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="field-input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className="field-input" type="password" placeholder="Temporary password (8+ chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <select className="field-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="STAFF">Staff (bookings only)</option>
          <option value="ADMIN">Admin (full access)</option>
        </select>
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Account</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}
      <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: -20, marginBottom: 24 }}>
        Staff can view and update bookings but can&apos;t change prices, delete content, or manage other accounts.
      </p>

      {loading ? (
        <div className="admin-table" style={{ padding: 20 }}>
          {[1, 2].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : (
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>
                  <button className="btn-ghost" onClick={() => changeRole(u)} style={{ marginRight: 12 }}>
                    Make {u.role === 'ADMIN' ? 'Staff' : 'Admin'}
                  </button>
                  <button className="btn-back" onClick={() => setConfirmTarget(u.id)}>Remove</button>
                </td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24 }}>No accounts yet.</td></tr>}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Remove this account?"
        message="They will no longer be able to sign in."
        confirmLabel="Remove"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

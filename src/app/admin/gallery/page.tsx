'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import AdminHeader from '@/components/AdminHeader';
import ConfirmDialog from '@/components/ConfirmDialog';

type GalleryItem = {
  id: string;
  title: string;
  imageUrl: string;
  category: string | null;
  isFeatured: boolean;
};

const emptyForm = { title: '', imageUrl: '', category: '', isFeatured: true };
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const cloudinaryConfigured = Boolean(cloudName && uploadPreset);

export default function AdminGalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<string | null>(null);
  const [widgetReady, setWidgetReady] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/gallery');
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openUploadWidget() {
    if (!cloudinaryConfigured || !(window as any).cloudinary) return;
    const widget = (window as any).cloudinary.createUploadWidget(
      { cloudName, uploadPreset, sources: ['local', 'camera'], multiple: false, cropping: true },
      (err: any, result: any) => {
        if (!err && result?.event === 'success') {
          setForm((f) => ({ ...f, imageUrl: result.info.secure_url }));
        }
      }
    );
    widget.open();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Could not add photo.'); return; }
    setForm(emptyForm);
    load();
  }

  async function toggleFeatured(item: GalleryItem) {
    await fetch(`/api/admin/gallery/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFeatured: !item.isFeatured }),
    });
    load();
  }

  async function remove() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/gallery/${confirmTarget}`, { method: 'DELETE' });
    setConfirmTarget(null);
    load();
  }

  return (
    <main className="wrap" style={{ maxWidth: 1000, paddingTop: 140, paddingBottom: 80 }}>
      {cloudinaryConfigured && (
        <Script src="https://upload-widget.cloudinary.com/global/all.js" strategy="afterInteractive" onReady={() => setWidgetReady(true)} />
      )}
      <AdminHeader />
      <p className="eyebrow">Studio Admin</p>
      <h1 style={{ fontSize: 30, marginTop: 8, marginBottom: 32 }}>Manage Gallery</h1>

      <form onSubmit={handleCreate} className="option-grid" style={{ marginBottom: 32, alignItems: 'end' }}>
        <input className="field-input" placeholder="Title (e.g. Bridal)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <input className="field-input" placeholder="Category (optional)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10 }}>
          <input className="field-input" placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} required style={{ flex: 1 }} />
          {cloudinaryConfigured && (
            <button type="button" className="btn-next" onClick={openUploadWidget} disabled={!widgetReady}>
              {widgetReady ? 'Upload Photo' : 'Loading…'}
            </button>
          )}
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
          Show on homepage
        </label>
        <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Add Photo</button>
      </form>
      {error && <div style={{ marginBottom: 16, fontSize: 14, padding: 12, borderRadius: 12, background: 'var(--blush)' }}>{error}</div>}
      {!cloudinaryConfigured && (
        <p style={{ fontSize: 13, color: 'var(--espresso-soft)', marginTop: -20, marginBottom: 24 }}>
          Paste a direct image URL for now. Set <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME</code> and{' '}
          <code>NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET</code> to enable the &quot;Upload Photo&quot; button instead.
        </p>
      )}

      {loading ? (
        <div className="gallery-grid">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton-row" style={{ height: 160, borderRadius: 16 }} />)}
        </div>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => (
            <div key={item.id} className="gallery-item" style={{ position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageUrl} alt={item.title} />
              <span>{item.title}</span>
              <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 6 }}>
                <button
                  onClick={() => toggleFeatured(item)}
                  style={{ fontSize: 11, padding: '4px 8px', borderRadius: 100, border: 'none', cursor: 'pointer', background: item.isFeatured ? 'var(--rosegold)' : '#fff', color: item.isFeatured ? '#fff' : 'var(--espresso)' }}
                >
                  {item.isFeatured ? 'Shown' : 'Hidden'}
                </button>
                <button onClick={() => setConfirmTarget(item.id)} style={{ fontSize: 11, padding: '4px 8px', borderRadius: 100, border: 'none', cursor: 'pointer', background: '#fff' }}>✕</button>
              </div>
            </div>
          ))}
          {items.length === 0 && <p style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 24 }}>No photos yet.</p>}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmTarget}
        title="Delete this photo?"
        message="This can't be undone."
        confirmLabel="Delete"
        danger
        onConfirm={remove}
        onCancel={() => setConfirmTarget(null)}
      />
    </main>
  );
}

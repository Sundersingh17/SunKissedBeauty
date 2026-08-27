'use client';

import { useState, useEffect } from 'react';

type Photo = { imageUrl: string; title: string };

/**
 * Renders the gallery photo, falling back to a soft placeholder (matching the site's own
 * palette) instead of the browser's default broken-image icon if a URL is dead/unreachable
 * — e.g. an expired Unsplash link or a deleted Cloudinary asset entered via the admin panel.
 */
function GalleryImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        style={{
          width: '100%', aspectRatio: '1 / 1', display: 'flex', alignItems: 'center',
          justifyContent: 'center', background: 'var(--champagne)', color: 'var(--espresso-soft)',
          fontSize: 13, textAlign: 'center', padding: 16,
        }}
      >
        {alt || 'Photo unavailable'}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

export default function GalleryLightbox({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    if (index === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setIndex(null);
      if (e.key === 'ArrowRight') setIndex((i) => (i === null ? null : (i + 1) % photos.length));
      if (e.key === 'ArrowLeft') setIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length));
    }
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, photos.length]);

  return (
    <>
      <div className="gallery-grid">
        {photos.map((item, i) => (
          <div key={i} className="gallery-item" onClick={() => setIndex(i)} style={{ cursor: 'zoom-in' }}>
            <GalleryImage src={item.imageUrl} alt={item.title} />
            <span>{item.title}</span>
          </div>
        ))}
      </div>

      {index !== null && (
        <div
          onClick={() => setIndex(null)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(20,14,11,0.92)', zIndex: 500,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
            animation: 'fadeIn .25s ease',
          }}
        >
          <button
            onClick={() => setIndex(null)}
            aria-label="Close"
            style={{ position: 'absolute', top: 24, right: 24, background: 'none', border: 'none', color: '#fff', fontSize: 32, cursor: 'pointer' }}
          >
            &times;
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIndex((i) => (i === null ? null : (i - 1 + photos.length) % photos.length)); }}
            aria-label="Previous"
            style={{ position: 'absolute', left: 24, background: 'none', border: 'none', color: '#fff', fontSize: 40, cursor: 'pointer' }}
          >
            ‹
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[index].imageUrl}
            alt={photos[index].title}
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '85vw', maxHeight: '85vh', borderRadius: 16, animation: 'scaleIn .25s ease' }}
          />
          <button
            onClick={(e) => { e.stopPropagation(); setIndex((i) => (i === null ? null : (i + 1) % photos.length)); }}
            aria-label="Next"
            style={{ position: 'absolute', right: 24, background: 'none', border: 'none', color: '#fff', fontSize: 40, cursor: 'pointer' }}
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}

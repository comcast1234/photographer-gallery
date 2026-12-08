'use client';

import { ChangeEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';

type Photo = { id: string; src: string; title: string; category: string; uploaded?: boolean };

const starterPhotos: Photo[] = [
  { id: 'p1', src: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=85', title: 'The first look', category: 'Ceremony' },
  { id: 'p2', src: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1000&q=85', title: 'Golden hour', category: 'Portraits' },
  { id: 'p3', src: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=85', title: 'Just married', category: 'Portraits' },
  { id: 'p4', src: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=85', title: 'A little celebration', category: 'Reception' },
  { id: 'p5', src: 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?auto=format&fit=crop&w=1000&q=85', title: 'The details', category: 'Details' },
  { id: 'p6', src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0e4a6?auto=format&fit=crop&w=1000&q=85', title: 'A quiet moment', category: 'Ceremony' },
  { id: 'p7', src: 'https://images.unsplash.com/photo-1507504031003-b417219a0 타?auto=format&fit=crop&w=1000&q=85', title: 'All together', category: 'Reception' },
  { id: 'p8', src: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=1000&q=85', title: 'The happy tears', category: 'Ceremony' },
  { id: 'p9', src: 'https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=1000&q=85', title: 'The dance floor', category: 'Reception' },
  { id: 'p10', src: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1000&q=85', title: 'A favorite portrait', category: 'Portraits' },
  { id: 'p11', src: 'https://images.unsplash.com/photo-1513278974582-3e1b4a4fa21e?auto=format&fit=crop&w=1000&q=85', title: 'Flowers for the day', category: 'Details' },
  { id: 'p12', src: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1000&q=85', title: 'One more toast', category: 'Reception' },
];
const categories = ['All photos', 'Portraits', 'Ceremony', 'Reception', 'Details'];
const DB_NAME = 'gather-gallery';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function readSaved(): Promise<{ photos: Photo[]; selected: string[] } | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const request = db.transaction('state', 'readonly').objectStore('state').get('gallery');
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  } catch { return null; }
}
async function saveState(value: { photos: Photo[]; selected: string[] }) {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(value, 'gallery');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch { /* The gallery still works for the current browser session. */ }
}

export default function GalleryApp() {
  const [photos, setPhotos] = useState<Photo[]>(starterPhotos);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState('All photos');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [context, setContext] = useState<{ x: number; y: number; id: string } | null>(null);
  const [lightbox, setLightbox] = useState<Photo | null>(null);
  const [clientView, setClientView] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => { readSaved().then((saved) => { if (saved) { setPhotos(saved.photos); setSelected(saved.selected); } }); }, []);
  useEffect(() => { if (typeof window !== 'undefined') void saveState({ photos, selected }); }, [photos, selected]);
  useEffect(() => {
    const close = () => setContext(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close);
    return () => { window.removeEventListener('click', close); window.removeEventListener('scroll', close); };
  }, []);

  const visiblePhotos = useMemo(() => photos.filter((photo) =>
    (activeCategory === 'All photos' || photo.category === activeCategory) &&
    photo.title.toLowerCase().includes(search.toLowerCase())), [photos, activeCategory, search]);
  const selectedPhotos = photos.filter((photo) => selected.includes(photo.id));

  function toggleSelection(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  function removePhoto(id: string) {
    const photo = photos.find((item) => item.id === id);
    setPhotos((current) => current.filter((item) => item.id !== id));
    setSelected((current) => current.filter((item) => item !== id));
    setContext(null);
    setNotice(`“${photo?.title ?? 'Photo'}” removed from this gallery`);
    window.setTimeout(() => setNotice(''), 2800);
  }
  function onPhotoContext(event: MouseEvent, id: string) {
    event.preventDefault();
    setContext({ x: Math.min(event.clientX, window.innerWidth - 190), y: Math.min(event.clientY, window.innerHeight - 80), id });
  }
  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'));
    const newPhotos = await Promise.all(files.map((file) => new Promise<Photo>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ id: `upload-${crypto.randomUUID()}`, src: String(reader.result), title: file.name.replace(/\.[^.]+$/, ''), category: 'Portraits', uploaded: true });
      reader.readAsDataURL(file);
    })));
    setPhotos((current) => [...newPhotos, ...current]);
    if (files.length) setNotice(`${files.length} photo${files.length === 1 ? '' : 's'} added to the gallery`);
    if (uploadRef.current) uploadRef.current.value = '';
    window.setTimeout(() => setNotice(''), 2800);
  }
  async function shareGallery() {
    const url = `${window.location.origin}${window.location.pathname}?gallery=the-wedding-of-emma-and-james`;
    try { await navigator.clipboard.writeText(url); setNotice('Gallery link copied — ready to share with your clients'); }
    catch { window.prompt('Copy your gallery link', url); }
    window.setTimeout(() => setNotice(''), 3200);
  }
  function downloadPhoto(photo: Photo) {
    const link = document.createElement('a');
    link.href = photo.src;
    link.download = `${photo.title.replace(/[^a-z0-9-_ ]/gi, '').replace(/\s+/g, '-') || 'photo'}.jpg`;
    document.body.appendChild(link); link.click(); link.remove();
  }

  return (
    <main className="app-shell" onContextMenu={(event) => { if ((event.target as HTMLElement).closest('.photo-card')) return; event.preventDefault(); }}>
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Gather home"><span className="brand-mark">g.</span><span>gather<span className="brand-dot">.</span></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch"><span className="avatar photographer-avatar">A</span><span className="workspace-copy"><b>Amelia Rose</b><small>Photographer</small></span><span className="chevrons">⌄</span></button>
        <div className="side-section-label">YOUR STUDIO</div>
        <button className="nav-item"><span className="nav-icon">▦</span> Galleries <span className="nav-count">4</span></button>
        <button className="nav-item muted-nav"><span className="nav-icon">♡</span> Favorites</button>
        <button className="nav-item muted-nav"><span className="nav-icon">⚙</span> Settings</button>
        <div className="side-divider" />
        <div className="side-section-label">RECENT GALLERIES</div>
        <button className="recent-gallery active-recent"><span className="recent-thumb thumb-one"/><span><b>Emma & James</b><small>Wedding · Oct 12</small></span><span className="online-dot"/></button>
        <button className="recent-gallery"><span className="recent-thumb thumb-two"/><span><b>The Parkers</b><small>Family · Sep 28</small></span></button>
        <button className="recent-gallery"><span className="recent-thumb thumb-three"/><span><b>Sophie’s portraits</b><small>Portrait · Sep 14</small></span></button>
        <button className="new-gallery">＋ <span>New gallery</span></button>
        <div className="sidebar-bottom"><div className="storage-head"><span>Storage</span><span>2.4 <small>/ 10 GB</small></span></div><div className="storage-track"><span/></div><div className="storage-note">You’re making beautiful things.</div><button className="profile-row"><span className="avatar profile-avatar">AR</span><span><b>Amelia Rose</b><small>Free plan</small></span><span className="more">···</span></button></div>
      </aside>

      <section className="main-panel">
        <header className="topbar"><div className="breadcrumbs"><span>Galleries</span><span className="crumb-slash">/</span><b>Emma & James</b></div><div className="top-actions"><button className="help-button">? <span>Help</span></button><span className="top-separator"/><button className="top-avatar">AR</button></div></header>
        <div className="content-wrap">
          <div className="gallery-heading"><div><div className="eyebrow"><span className="status-dot"/> PUBLISHED GALLERY <span className="eyebrow-separator">·</span> OCTOBER 12, 2024</div><h1>Emma <span className="ampersand">&</span> James</h1><p className="gallery-subtitle">A day full of love, laughter, and little moments.</p></div><div className="heading-actions"><button className="outline-button" onClick={() => setClientView((value) => !value)}><span className="eye-icon">◉</span> {clientView ? 'Photographer view' : 'Preview as client'}</button><button className="share-button" onClick={shareGallery}><span>↗</span> Share gallery</button></div></div>
          {clientView && <div className="client-banner"><span>♡</span><span><b>Client preview is on.</b> Choose photos below, just like your clients would.</span><button onClick={() => setClientView(false)}>Exit preview ×</button></div>}
          <section className="cover-card"><div className="cover-image"/><div className="cover-shade"/><div className="cover-content"><span className="cover-kicker">A WEDDING TO REMEMBER</span><h2>Emma <i>&</i> James</h2><p>OCTOBER 12, 2024 <span>·</span> HUDSON VALLEY, NY</p></div><div className="cover-badge"><span>✦</span> YOUR STORY, BEAUTIFULLY KEPT</div><button className="edit-cover" aria-label="Edit cover photo">✎</button></section>
          <section className="gallery-summary"><div className="summary-item"><span className="summary-icon photo-icon">▧</span><span><b>{photos.length} photographs</b><small>Curated with love</small></span></div><span className="summary-divider"/><div className="summary-item"><span className="summary-icon calendar-icon">▢</span><span><b>Delivered Oct 18, 2024</b><small>Last updated 2 days ago</small></span></div><span className="summary-spacer"/><div className="selection-summary"><span className="selection-heart">♡</span><b>{selected.length} selected</b><span className="selection-helper">by you</span></div></section>
          <div className="photos-heading"><div><h2>The photographs</h2><p>Take your time. Pick the moments you want to keep.</p></div><button className="upload-button" onClick={() => uploadRef.current?.click()}><span>＋</span> Add photos</button><input ref={uploadRef} type="file" accept="image/*" multiple hidden onChange={uploadFiles}/></div>
          <div className="toolbar"><div className="category-tabs">{categories.map((category) => <button key={category} className={activeCategory === category ? 'category-tab active-tab' : 'category-tab'} onClick={() => setActiveCategory(category)}>{category}{category === 'All photos' && <span className="tab-count">{photos.length}</span>}</button>)}</div><div className="view-tools"><label className="search-box"><span>⌕</span><input aria-label="Search photos" placeholder="Find a photo..." value={search} onChange={(e) => setSearch(e.target.value)}/><kbd>⌘ K</kbd></label><button className="sort-button">↕ <span>Newest first</span>⌄</button></div></div>
          <div className="hint-line"><span className="hint-sparkle">✦</span> <b>A little tip</b> — Right-click any photo to remove it from this gallery. You can also use the <span className="inline-remove">···</span> menu.</div>
          <div className="photo-grid">{visiblePhotos.map((photo, index) => <article className="photo-card" key={photo.id} onContextMenu={(event) => onPhotoContext(event, photo.id)}>
            <button className="photo-image-button" onClick={() => setLightbox(photo)} aria-label={`View ${photo.title}`}><img src={photo.src} alt={photo.title} loading={index > 5 ? 'lazy' : 'eager'}/></button>
            <button className={`photo-select ${selected.includes(photo.id) ? 'is-selected' : ''}`} onClick={() => toggleSelection(photo.id)} aria-label={selected.includes(photo.id) ? 'Remove from selection' : 'Select photo'}>{selected.includes(photo.id) ? '✓' : ''}</button>
            <button className="photo-menu" onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setContext({ x: Math.min(rect.left, window.innerWidth - 190), y: rect.bottom + 5, id: photo.id }); }} aria-label="Photo options">···</button>
            <div className="photo-caption"><span><b>{photo.title}</b><small>{photo.category}</small></span>{selected.includes(photo.id) && <span className="caption-heart">♥</span>}</div>
            {clientView && <button className="download-photo" onClick={() => downloadPhoto(photo)}>↓ Download</button>}
          </article>)}</div>
          {!visiblePhotos.length && <div className="empty-state"><span>⌕</span><b>No photos found</b><p>Try another search or choose a different collection.</p></div>}
          <footer className="gallery-footer"><span>Made with <b>gather.</b></span><span>Beautiful memories, kept close. <span className="footer-heart">♡</span></span><button onClick={shareGallery}>Share gallery ↗</button></footer>
        </div>
      </section>

      {selected.length > 0 && <div className="selection-bar"><div className="selection-bar-icon">♥</div><div><b>{selected.length} {selected.length === 1 ? 'photo' : 'photos'} selected</b><small>These are your favorites from the gallery</small></div><div className="selection-bar-actions"><button className="clear-selection" onClick={() => setSelected([])}>Clear</button><button className="download-selected" onClick={() => selectedPhotos.forEach(downloadPhoto)}>↓ Download selected</button></div></div>}
      {context && <div className="context-menu" style={{ left: context.x, top: context.y }} onClick={(event) => event.stopPropagation()}><button onClick={() => { const photo = photos.find((item) => item.id === context.id); if (photo) setLightbox(photo); setContext(null); }}>◉ <span>View photo</span></button><button className="remove-action" onClick={() => removePhoto(context.id)}>⌫ <span>Remove from gallery</span></button></div>}
      {lightbox && <div className="lightbox" onClick={() => setLightbox(null)}><button className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">×</button><button className="lightbox-download" onClick={(event) => { event.stopPropagation(); downloadPhoto(lightbox); }}>↓ Download</button><img src={lightbox.src} alt={lightbox.title} onClick={(event) => event.stopPropagation()}/><div className="lightbox-caption">{lightbox.title} <span>· {lightbox.category}</span></div></div>}
      {notice && <div className="toast"><span>✓</span>{notice}</div>}
    </main>
  );
}

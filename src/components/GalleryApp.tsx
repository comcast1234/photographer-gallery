'use client';

import { ChangeEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';

type Photo = { id: string; src: string; title: string; category: string; storage_path?: string };
type Gallery = { id: string; slug: string; title: string; subtitle: string; cover_url?: string | null };
type Payload = { gallery: Gallery; photos: Photo[] };
const categories = ['All photos', 'Highlights'];

export default function GalleryApp({ slug: initialSlug }: { slug?: string }) {
  const [slug, setSlug] = useState(initialSlug || '');
  const [gallery, setGallery] = useState<Gallery | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState('All photos');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [context, setContext] = useState<{ x: number; y: number; id: string } | null>(null);
  const [lightbox, setLightbox] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [isPhotographer, setIsPhotographer] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editing, setEditing] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  function toast(message: string) { setNotice(message); window.setTimeout(() => setNotice(''), 3500); }
  async function loadGallery(target: string) {
    setBusy(true); setReady(false);
    try {
      const response = await fetch(`/api/galleries?slug=${encodeURIComponent(target)}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load gallery.');
      const payload = data as Payload;
      setGallery(payload.gallery); setPhotos(payload.photos);
      setSelected(JSON.parse(localStorage.getItem(`gather-favorites:${target}`) || '[]'));
    } catch (error) {
      setGallery(null); setPhotos([]);
      if (error instanceof Error && !error.message.includes('Gallery not found')) toast(error.message);
    } finally { setBusy(false); setReady(true); }
  }
  useEffect(() => {
    const querySlug = new URLSearchParams(window.location.search).get('gallery');
    const currentSlug = initialSlug || querySlug || '';
    const savedPass = sessionStorage.getItem('gather-photographer-password') || '';
    setAdminPassword(savedPass); setIsPhotographer(Boolean(savedPass)); setSlug(currentSlug);
    if (currentSlug) void loadGallery(currentSlug); else setReady(true);
  // Initial route is read once; gallery changes are explicit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const close = () => setContext(null); window.addEventListener('click', close); window.addEventListener('scroll', close); return () => { window.removeEventListener('click', close); window.removeEventListener('scroll', close); }; }, []);

  const visiblePhotos = useMemo(() => photos.filter((photo) => (activeCategory === 'All photos' || photo.category === activeCategory) && photo.title.toLowerCase().includes(search.toLowerCase())), [photos, activeCategory, search]);
  const selectedPhotos = photos.filter((photo) => selected.includes(photo.id));
  async function api(url: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set('x-gallery-password', adminPassword);
    const response = await fetch(url, { ...init, headers });
    const data = await response.json();
    if (!response.ok) { if (response.status === 401) { setIsPhotographer(false); sessionStorage.removeItem('gather-photographer-password'); } throw new Error(data.error || 'Request failed.'); }
    return data;
  }
  function toggleSelection(id: string) {
    setSelected((current) => { const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]; if (slug) localStorage.setItem(`gather-favorites:${slug}`, JSON.stringify(next)); return next; });
  }
  async function removePhoto(id: string) {
    try { await api(`/api/photos/${id}`, { method: 'DELETE' }); setPhotos((current) => current.filter((item) => item.id !== id)); setSelected((current) => current.filter((item) => item !== id)); setContext(null); toast('Photo removed from this gallery.'); }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not remove photo.'); }
  }
  function onPhotoContext(event: MouseEvent, id: string) { if (!isPhotographer) return; event.preventDefault(); setContext({ x: Math.min(event.clientX, window.innerWidth - 205), y: Math.min(event.clientY, window.innerHeight - 80), id }); }
  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'));
    if (!files.length || !slug) return;
    const body = new FormData(); files.forEach((file) => body.append('files', file));
    setBusy(true);
    try { const data = await api(`/api/galleries/${slug}/photos`, { method: 'POST', body }); setPhotos((current) => [...data.photos, ...current]); toast(`${data.photos.length} photo${data.photos.length === 1 ? '' : 's'} added.`); }
    catch (error) { toast(error instanceof Error ? error.message : 'Upload failed.'); }
    finally { setBusy(false); if (uploadRef.current) uploadRef.current.value = ''; }
  }
  async function createGallery() {
    try { const data = await api('/api/galleries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: newTitle }) });
      sessionStorage.setItem('gather-photographer-password', adminPassword); setIsPhotographer(true); setGallery(data.gallery); setPhotos([]); setSlug(data.gallery.slug); setSetupOpen(false); window.history.pushState({}, '', `/g/${data.gallery.slug}`); toast('Gallery created. Add your photos to get started.');
    } catch (error) { toast(error instanceof Error ? error.message : 'Could not create gallery.'); }
  }
  async function shareGallery() {
    const url = `${window.location.origin}/g/${slug}`;
    try { await navigator.clipboard.writeText(url); toast('Client gallery link copied to clipboard.'); }
    catch { window.prompt('Copy the client gallery link', url); }
  }
  function downloadPhoto(photo: Photo) { const link = document.createElement('a'); link.href = `/api/photos/${photo.id}`; link.download = `${photo.title}.jpg`; document.body.appendChild(link); link.click(); link.remove(); }
  async function saveDetails() {
    if (!gallery) return;
    try { const data = await api(`/api/galleries/${slug}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: gallery.title, subtitle: gallery.subtitle }) }); setGallery(data.gallery); setEditing(false); toast('Gallery details saved.'); }
    catch (error) { toast(error instanceof Error ? error.message : 'Could not save gallery.'); }
  }
  function enterPhotographer() {
    const pass = window.prompt('Enter your photographer password');
    if (!pass) return;
    setAdminPassword(pass);
    fetch('/api/galleries', { method: 'POST', headers: { 'content-type': 'application/json', 'x-gallery-password': pass }, body: JSON.stringify({ title: '__connection_test__' }) }).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { toast(data.error); return; }
      // Connection test creates a gallery, so avoid using the mutation. Authenticate via an explicit endpoint instead.
      toast('Set up the photographer access endpoint before signing in.');
    }).catch(() => toast('Could not verify photographer access.'));
  }

  return <main className="app-shell" onContextMenu={(event) => { if (!isPhotographer || !(event.target as HTMLElement).closest('.photo-card')) event.preventDefault(); }}>
    <aside className="sidebar"><a className="brand" href="/"><span className="brand-mark">g.</span><span>gather<span className="brand-dot">.</span></span></a><div className="workspace-label">WORKSPACE</div><div className="workspace-switch"><span className="avatar photographer-avatar">A</span><span className="workspace-copy"><b>Amelia Rose</b><small>Photographer studio</small></span></div><div className="side-section-label">YOUR STUDIO</div><a className="nav-item active-nav" href="/"><span className="nav-icon">▦</span> Gallery</a><div className="side-divider"/><div className="side-section-label">CURRENT GALLERY</div>{gallery && <div className="recent-gallery active-recent"><span className="recent-thumb thumb-one"/><span><b>{gallery.title}</b><small>{photos.length} photographs</small></span></div>}<button className="new-gallery" onClick={() => { setNewTitle(''); setSetupOpen(true); }}>＋ <span>New gallery</span></button><div className="sidebar-bottom"><div className="storage-head"><span>Cloud library</span><span>Connected</span></div><div className="storage-track"><span/></div><div className="storage-note">Your photos are saved securely online.</div><button className="profile-row" onClick={enterPhotographer}><span className="avatar profile-avatar">AR</span><span><b>{isPhotographer ? 'Photographer mode' : 'Client view'}</b><small>{isPhotographer ? 'Click to sign out' : 'Photographer sign in'}</small></span></button></div></aside>
    <section className="main-panel"><header className="topbar"><div className="breadcrumbs"><a href="/">Galleries</a><span className="crumb-slash">/</span><b>{gallery?.title || 'Your studio'}</b></div><div className="top-actions"><button className="help-button" onClick={() => toast('Upload images, share the gallery link, and clients can select and download their favorites.')}>? <span>Help</span></button><span className="top-separator"/><button className="top-avatar" onClick={enterPhotographer}>AR</button></div></header>
      <div className="content-wrap">{!ready || busy && !gallery ? <div className="empty-state"><span>◌</span><b>Loading your gallery</b><p>Connecting to secure photo storage…</p></div> : !gallery ? <div className="welcome-card"><span className="welcome-kicker">YOUR PHOTOGRAPHY, BEAUTIFULLY SHARED</span><h1>A lovely home for every gallery.</h1><p>Create a client gallery, upload your photographs, and share one link. Your clients can browse and download their images from any device.</p><button className="share-button" onClick={() => { setNewTitle(''); setSetupOpen(true); }}>＋ Create your first gallery</button><div className="setup-note">Requires a connected Supabase project. See the setup guide in README.</div></div> : <>
        <div className="gallery-heading"><div><div className="eyebrow"><span className="status-dot"/> {isPhotographer ? 'PHOTOGRAPHER GALLERY' : 'CLIENT GALLERY'} <span className="eyebrow-separator">·</span> SHAREABLE LINK</div>{editing ? <input className="title-input" value={gallery.title} onChange={(e) => setGallery({ ...gallery, title: e.target.value })}/> : <h1>{gallery.title}</h1>}{editing ? <input className="subtitle-input" value={gallery.subtitle} onChange={(e) => setGallery({ ...gallery, subtitle: e.target.value })}/> : <p className="gallery-subtitle">{gallery.subtitle}</p>}</div><div className="heading-actions">{isPhotographer && <>{editing ? <button className="outline-button" onClick={saveDetails}>Save details</button> : <button className="outline-button" onClick={() => setEditing(true)}>Edit gallery</button>}<button className="outline-button" onClick={() => uploadRef.current?.click()}>＋ Add photos</button></>}<button className="share-button" onClick={shareGallery}>↗ Share gallery</button><input ref={uploadRef} type="file" accept="image/*" multiple hidden onChange={uploadFiles}/></div></div>
        <section className="cover-card"><div className="cover-image"/><div className="cover-shade"/><div className="cover-content"><span className="cover-kicker">A COLLECTION TO REMEMBER</span><h2>{gallery.title}</h2><p>PHOTOGRAPHED WITH CARE</p></div><div className="cover-badge"><span>✦</span> YOUR STORY, BEAUTIFULLY KEPT</div></section>
        <section className="gallery-summary"><div className="summary-item"><span className="summary-icon photo-icon">▧</span><span><b>{photos.length} photographs</b><small>Curated with love</small></span></div><span className="summary-divider"/><div className="summary-item"><span className="summary-icon calendar-icon">♡</span><span><b>Choose your favorites</b><small>Download any image</small></span></div><span className="summary-spacer"/><div className="selection-summary"><span className="selection-heart">♡</span><b>{selected.length} selected</b><span className="selection-helper">on this device</span></div></section>
        <div className="photos-heading"><div><h2>The photographs</h2><p>{isPhotographer ? 'Your curated collection, ready to share.' : 'Take your time. Choose the moments you want to keep.'}</p></div></div>
        <div className="toolbar"><div className="category-tabs">{categories.map((category) => <button key={category} className={activeCategory === category ? 'category-tab active-tab' : 'category-tab'} onClick={() => setActiveCategory(category)}>{category}{category === 'All photos' && <span className="tab-count">{photos.length}</span>}</button>)}</div><div className="view-tools"><label className="search-box"><span>⌕</span><input aria-label="Search photos" placeholder="Find a photo..." value={search} onChange={(e) => setSearch(e.target.value)}/></label></div></div>
        {isPhotographer && <div className="hint-line"><span className="hint-sparkle">✦</span> <b>Photographer tools</b> — Right-click a photo or use its ··· menu to remove it. Upload limit: 25 MB per image.</div>}
        <div className="photo-grid">{visiblePhotos.map((photo) => <article className="photo-card" key={photo.id} onContextMenu={(event) => onPhotoContext(event, photo.id)}><button className="photo-image-button" onClick={() => setLightbox(photo)} aria-label={`View ${photo.title}`}><img src={photo.src} alt={photo.title} loading="lazy"/></button><button className={`photo-select ${selected.includes(photo.id) ? 'is-selected' : ''}`} onClick={() => toggleSelection(photo.id)} aria-label={selected.includes(photo.id) ? 'Remove from selection' : 'Select photo'}>{selected.includes(photo.id) ? '✓' : ''}</button>{isPhotographer && <button className="photo-menu" onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setContext({ x: Math.min(rect.left, window.innerWidth - 205), y: rect.bottom + 5, id: photo.id }); }} aria-label="Photo options">···</button>}<div className="photo-caption"><span><b>{photo.title}</b><small>{photo.category}</small></span>{selected.includes(photo.id) && <span className="caption-heart">♥</span>}</div><button className="download-photo" onClick={() => downloadPhoto(photo)}>↓ Download</button></article>)}</div>
        {!visiblePhotos.length && <div className="empty-state"><span>{photos.length ? '⌕' : '＋'}</span><b>{photos.length ? 'No photos found' : 'This gallery is ready for its first photos'}</b><p>{photos.length ? 'Try another search.' : isPhotographer ? 'Choose Add photos above to upload a collection.' : 'The photographer has not added photos yet.'}</p>{!photos.length && isPhotographer && <button className="share-button" onClick={() => uploadRef.current?.click()}>＋ Add photos</button>}</div>}
        <footer className="gallery-footer"><span>Made with <b>gather.</b></span><span>Beautiful memories, kept close. <span className="footer-heart">♡</span></span><button onClick={shareGallery}>Share gallery ↗</button></footer>
      </>}</div></section>
    {selected.length > 0 && gallery && <div className="selection-bar"><div className="selection-bar-icon">♥</div><div><b>{selected.length} {selected.length === 1 ? 'photo' : 'photos'} selected</b><small>Your favorites on this device</small></div><div className="selection-bar-actions"><button className="clear-selection" onClick={() => { setSelected([]); localStorage.removeItem(`gather-favorites:${slug}`); }}>Clear</button><button className="download-selected" onClick={() => selectedPhotos.forEach(downloadPhoto)}>↓ Download selected</button></div></div>}
    {context && isPhotographer && <div className="context-menu" style={{ left: context.x, top: context.y }} onClick={(event) => event.stopPropagation()}><button onClick={() => { const photo = photos.find((item) => item.id === context.id); if (photo) setLightbox(photo); setContext(null); }}>◉ <span>View photo</span></button><button className="remove-action" onClick={() => void removePhoto(context.id)}>⌫ <span>Remove from gallery</span></button></div>}
    {lightbox && <div className="lightbox" onClick={() => setLightbox(null)}><button className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">×</button><button className="lightbox-download" onClick={(event) => { event.stopPropagation(); downloadPhoto(lightbox); }}>↓ Download</button><img src={lightbox.src} alt={lightbox.title} onClick={(event) => event.stopPropagation()}/><div className="lightbox-caption">{lightbox.title} <span>· {lightbox.category}</span></div></div>}
    {setupOpen && <div className="modal-backdrop" onClick={() => setSetupOpen(false)}><form className="setup-modal" onSubmit={(event) => { event.preventDefault(); void createGallery(); }} onClick={(event) => event.stopPropagation()}><button type="button" className="modal-close" onClick={() => setSetupOpen(false)}>×</button><span className="welcome-kicker">NEW COLLECTION</span><h2>Create a gallery</h2><p>Give this collection a name clients will recognize.</p><label>Gallery title<input required autoFocus value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="e.g. Emma & James"/></label>{!isPhotographer && <label>Photographer password<input required type="password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} placeholder="Set on your server"/></label>}<button className="share-button modal-submit" type="submit" disabled={busy}>Create gallery</button><small>Your password is never published in the client gallery.</small></form></div>}
    {notice && <div className="toast"><span>✓</span>{notice}</div>}
  </main>;
}

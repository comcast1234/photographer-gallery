# Gather — Photographer Gallery

A responsive Next.js gallery experience for photographers to curate photos, share a client-facing gallery link, and let clients choose and download individual images.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Included

- Responsive gallery layout with collections, search, preview-as-client mode, and a share-link action.
- Upload multiple images from your device; uploaded photos and selections are persisted in the browser's IndexedDB.
- Right-click a photo (or use its visible ··· menu on touch devices) to remove it from the gallery.
- Clients can select favorites, download photos individually, or download their selected images one by one.
- Sample wedding photos are included as a visual starting point.

## Hosting and real multi-device galleries

Deploy the Next.js app to Vercel for straightforward hosting. The current build is a front-end prototype: uploads and selections are stored only in the current browser, so they do **not** sync to another device or another client yet. The share action copies a gallery URL, but a production client-sharing workflow needs a server-side database and object storage (for example Supabase Storage + Postgres, or Vercel Blob + a database), authentication/authorization, and gallery-specific routes. Configure those services before using it for private client delivery. Do not treat the demo gallery URL as access-controlled.

Uploaded images are kept in the browser's IndexedDB; clear site data to remove them. Demo photos load from Unsplash.

# Gather — photographer gallery

A Next.js app for photographers to create shareable client galleries. Galleries and uploaded images are stored in Supabase so the same share link and photos work on phones, tablets, and computers.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Create a Supabase project at [supabase.com](https://supabase.com).
3. In the Supabase SQL Editor, run the full contents of [`supabase/schema.sql`](supabase/schema.sql). This creates the gallery/photo tables and the public image bucket.
4. Copy `.env.example` to `.env.local` and fill in the values from Supabase **Project Settings → API**:

   ```env
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   GALLERY_ADMIN_PASSWORD=choose-a-long-unique-password
   # Optional; defaults to gallery-photos
   SUPABASE_STORAGE_BUCKET=gallery-photos
   ```

   `SUPABASE_SERVICE_ROLE_KEY` and `GALLERY_ADMIN_PASSWORD` are server secrets. Never prefix them with `NEXT_PUBLIC_` or commit their actual values.
5. Run `npm run dev`, then open [http://localhost:3000](http://localhost:3000).
6. Choose **New gallery**, enter your server-configured photographer password and a title, then upload photos.

## Using the website

- A photographer creates a gallery and uploads up to 30 images per batch (25 MB max per image).
- Use **Share gallery** to copy a permanent link like `/g/emma-james-a1b2c3`. Send that link to clients.
- Clients can choose favorites on their current device and download single photos or all selected photos. Favorites are saved in that browser, not shared with other visitors.
- In photographer mode, right-click a photo or open its `···` menu to remove it. Touch users have the visible menu.
- Gallery metadata, photos, and deletions are stored in Supabase and visible from any device.

## Deploy to Vercel

Import this GitHub repository into Vercel. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GALLERY_ADMIN_PASSWORD` as server environment variables for Production (and Preview if desired), then deploy. Keep the Supabase bucket public for public client download links. The API handles image downloads as attachments. Do not use the service-role key in browser code.

## Security and production notes

This starter has one shared photographer password (configured as `GALLERY_ADMIN_PASSWORD`) rather than individual user accounts. Protect the password and use HTTPS. Anyone who has a gallery URL can view and download its photos; the gallery URL is a bearer link, not an access code. For confidential delivery, add per-gallery passwords or user authentication before sharing. Add rate limiting and server-side request size limits at the hosting layer for a public production deployment. Supabase service-role access bypasses database row-level security and is only used in Next.js server routes.

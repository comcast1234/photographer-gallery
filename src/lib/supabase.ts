import { createClient } from '@supabase/supabase-js';

export function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Gallery storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the server environment.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export function requirePhotographer(request: Request) {
  const expected = process.env.GALLERY_ADMIN_PASSWORD;
  if (!expected) throw new Error('Photographer access is not configured. Set GALLERY_ADMIN_PASSWORD on the server.');
  const provided = request.headers.get('x-gallery-password');
  if (!provided || provided !== expected) return false;
  return true;
}

export function slugify(input: string) {
  return input.toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

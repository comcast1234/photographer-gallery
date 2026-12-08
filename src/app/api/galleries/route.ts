import { NextResponse } from 'next/server';
import { requirePhotographer, slugify, supabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'A gallery slug is required.' }, { status: 400 });
  try {
    const db = supabaseAdmin();
    const { data: gallery, error } = await db.from('galleries').select('id,slug,title,subtitle,cover_url,created_at').eq('slug', slug).maybeSingle();
    if (error) throw error;
    if (!gallery) return NextResponse.json({ error: 'Gallery not found.' }, { status: 404 });
    const { data: photos, error: photoError } = await db.from('photos').select('id,title,category,storage_path,created_at').eq('gallery_id', gallery.id).order('created_at', { ascending: false });
    if (photoError) throw photoError;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'gallery-photos';
    const result = (photos || []).map((photo) => ({ ...photo, src: db.storage.from(bucket).getPublicUrl(photo.storage_path).data.publicUrl }));
    return NextResponse.json({ gallery, photos: result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not load gallery.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!requirePhotographer(request)) return NextResponse.json({ error: 'Photographer password is incorrect.' }, { status: 401 });
  try {
    const body = await request.json() as { title?: string; subtitle?: string };
    const title = body.title?.trim();
    if (!title) return NextResponse.json({ error: 'Add a gallery title.' }, { status: 400 });
    const base = slugify(title) || 'gallery';
    const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;
    const { data, error } = await supabaseAdmin().from('galleries').insert({ title, slug, subtitle: body.subtitle?.trim() || 'A collection of moments, made to be kept.' }).select('id,slug,title,subtitle,cover_url,created_at').single();
    if (error) throw error;
    return NextResponse.json({ gallery: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not create gallery.' }, { status: 503 });
  }
}

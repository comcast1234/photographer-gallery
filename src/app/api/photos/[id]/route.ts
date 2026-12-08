import { NextResponse } from 'next/server';
import { requirePhotographer, supabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
type Params = { params: { id: string } };

export async function DELETE(request: Request, { params }: Params) {
  if (!requirePhotographer(request)) return NextResponse.json({ error: 'Photographer password is incorrect.' }, { status: 401 });
  try {
    const db = supabaseAdmin();
    const { data: photo, error } = await db.from('photos').select('id,storage_path').eq('id', params.id).single();
    if (error || !photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    const { error: deleteRowError } = await db.from('photos').delete().eq('id', params.id);
    if (deleteRowError) throw deleteRowError;
    const { error: storageError } = await db.storage.from(process.env.SUPABASE_STORAGE_BUCKET || 'gallery-photos').remove([photo.storage_path]);
    if (storageError) console.error('Unable to remove stored image:', storageError.message);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not remove photo.' }, { status: 503 });
  }
}

export async function GET(_request: Request, { params }: Params) {
  try {
    const db = supabaseAdmin();
    const { data: photo, error } = await db.from('photos').select('title,storage_path').eq('id', params.id).single();
    if (error || !photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    const url = db.storage.from(process.env.SUPABASE_STORAGE_BUCKET || 'gallery-photos').getPublicUrl(photo.storage_path).data.publicUrl;
    const image = await fetch(url);
    if (!image.ok) return NextResponse.json({ error: 'Could not retrieve photo.' }, { status: 502 });
    const ext = photo.storage_path.split('.').pop()?.toLowerCase() || 'jpg';
    const filename = `${photo.title.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-') || 'photo'}.${ext}`;
    return new Response(image.body, { headers: { 'Content-Type': image.headers.get('content-type') || 'application/octet-stream', 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, max-age=60' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Download failed.' }, { status: 503 });
  }
}

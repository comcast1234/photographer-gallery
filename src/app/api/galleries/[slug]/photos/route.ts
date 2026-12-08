import { NextResponse } from 'next/server';
import { requirePhotographer, supabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const maxDuration = 60;
type Params = { params: { slug: string } };

export async function POST(request: Request, { params }: Params) {
  if (!requirePhotographer(request)) return NextResponse.json({ error: 'Photographer password is incorrect.' }, { status: 401 });
  try {
    const form = await request.formData();
    const files = form.getAll('files').filter((file): file is File => file instanceof File);
    if (!files.length) return NextResponse.json({ error: 'Choose at least one image.' }, { status: 400 });
    if (files.length > 30) return NextResponse.json({ error: 'Upload up to 30 images at a time.' }, { status: 400 });
    const db = supabaseAdmin();
    const { data: gallery, error: galleryError } = await db.from('galleries').select('id').eq('slug', params.slug).single();
    if (galleryError || !gallery) return NextResponse.json({ error: 'Gallery not found.' }, { status: 404 });
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'gallery-photos';
    const uploaded: Array<{ id: string; title: string; category: string; storage_path: string; src: string }> = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: `${file.name} is larger than 25 MB.` }, { status: 413 });
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${gallery.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await db.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data: photo, error: insertError } = await db.from('photos').insert({ gallery_id: gallery.id, title: file.name.replace(/\.[^.]+$/, ''), category: 'Highlights', storage_path: path }).select('id,title,category,storage_path').single();
      if (insertError) { await db.storage.from(bucket).remove([path]); throw insertError; }
      uploaded.push({ ...photo, src: db.storage.from(bucket).getPublicUrl(path).data.publicUrl });
    }
    return NextResponse.json({ photos: uploaded }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload failed.' }, { status: 503 });
  }
}

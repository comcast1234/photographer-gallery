import { NextResponse } from 'next/server';
import { requirePhotographer, supabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';

type Params = { params: { slug: string } };
export async function PATCH(request: Request, { params }: Params) {
  if (!requirePhotographer(request)) return NextResponse.json({ error: 'Photographer password is incorrect.' }, { status: 401 });
  try {
    const body = await request.json() as { title?: string; subtitle?: string };
    const update: Record<string, string> = {};
    if (typeof body.title === 'string' && body.title.trim()) update.title = body.title.trim();
    if (typeof body.subtitle === 'string') update.subtitle = body.subtitle.trim();
    const { data, error } = await supabaseAdmin().from('galleries').update(update).eq('slug', params.slug).select('id,slug,title,subtitle,cover_url,created_at').single();
    if (error) throw error;
    return NextResponse.json({ gallery: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update gallery.' }, { status: 503 });
  }
}

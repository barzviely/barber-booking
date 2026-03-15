import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

function isAdmin(request: NextRequest): boolean {
  return request.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD;
}

export async function GET(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getSupabaseAdmin();
  const date = request.nextUrl.searchParams.get('date');
  const query = db.from('blocked_slots').select('*').order('block_date').order('start_time');
  const { data, error } = date ? await query.eq('block_date', date) : await query;

  if (error) return NextResponse.json({ error: 'Failed to fetch blocked slots' }, { status: 500 });

  return NextResponse.json({ blockedSlots: data });
}

export async function POST(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { blockDate, startTime, endTime, reason } = await request.json();

  if (!blockDate || !startTime || !endTime) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from('blocked_slots')
    .insert({ block_date: blockDate, start_time: startTime, end_time: endTime, reason })
    .select()
    .single();

  if (error) return NextResponse.json({ error: 'Failed to create blocked slot' }, { status: 500 });

  return NextResponse.json({ success: true, blockedSlot: data });
}

export async function DELETE(request: NextRequest) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const db = getSupabaseAdmin();
  const { error } = await db.from('blocked_slots').delete().eq('id', id);

  if (error) return NextResponse.json({ error: 'Failed to delete blocked slot' }, { status: 500 });

  return NextResponse.json({ success: true });
}

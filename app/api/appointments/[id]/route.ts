import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { deleteCalendarEvent } from '@/lib/google-calendar';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (request.headers.get('x-admin-password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const { status } = await request.json();

  const db = getSupabaseAdmin();

  const { data: appointment, error: fetchError } = await db
    .from('appointments')
    .select('google_event_id')
    .eq('id', id)
    .single();

  if (fetchError) {
    return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
  }

  if (status === 'cancelled' && appointment.google_event_id) {
    await deleteCalendarEvent(appointment.google_event_id);
  }

  const { error } = await db.from('appointments').update({ status }).eq('id', id);

  if (error) {
    return NextResponse.json({ error: 'Failed to update appointment' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { computeAvailableSlots } from '@/lib/availability';
import { BusinessSettings, Appointment, BlockedSlot } from '@/lib/types';

export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get('date');

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD' }, { status: 400 });
  }

  const db = getSupabaseAdmin();

  const [settingsResult, appointmentsResult, blockedResult] = await Promise.all([
    db.from('business_settings').select('*').single(),
    db.from('appointments').select('start_time, end_time').eq('appointment_date', date).eq('status', 'active'),
    db.from('blocked_slots').select('start_time, end_time').eq('block_date', date),
  ]);

  if (settingsResult.error) {
    return NextResponse.json({ error: 'Failed to load business settings' }, { status: 500 });
  }

  const availableSlots = computeAvailableSlots(
    date,
    settingsResult.data as BusinessSettings,
    (appointmentsResult.data ?? []) as Appointment[],
    (blockedResult.data ?? []) as BlockedSlot[]
  );

  return NextResponse.json({ date, availableSlots });
}

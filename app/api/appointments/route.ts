import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { computeAvailableSlots, addMinutesToTime } from '@/lib/availability';
import { createCalendarEvent } from '@/lib/google-calendar';
import { BusinessSettings, Appointment, BlockedSlot, CreateAppointmentRequest } from '@/lib/types';

export async function POST(request: NextRequest) {
  let body: CreateAppointmentRequest;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { customerName, customerPhone, date, startTime } = body;

  if (!customerName?.trim() || !customerPhone?.trim() || !date || !startTime) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
    return NextResponse.json({ error: 'Invalid date or time format' }, { status: 400 });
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

  const settings = settingsResult.data as BusinessSettings;

  const availableSlots = computeAvailableSlots(
    date,
    settings,
    (appointmentsResult.data ?? []) as Appointment[],
    (blockedResult.data ?? []) as BlockedSlot[]
  );

  if (!availableSlots.includes(startTime)) {
    return NextResponse.json({ error: 'This time slot is not available' }, { status: 409 });
  }

  const endTime = addMinutesToTime(startTime, settings.slot_duration_minutes);

  const googleEventId = await createCalendarEvent({
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    date,
    startTime,
    endTime,
  });

  const { data: appointment, error: insertError } = await db
    .from('appointments')
    .insert({
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      appointment_date: date,
      start_time: startTime,
      end_time: endTime,
      status: 'active',
      google_event_id: googleEventId,
    })
    .select('id, customer_name')
    .single();

  if (insertError) {
    return NextResponse.json({ error: 'Failed to save appointment' }, { status: 500 });
  }

  return NextResponse.json({ success: true, appointment });
}

export async function GET(request: NextRequest) {
  if (request.headers.get('x-admin-password') !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getSupabaseAdmin();

  const { data, error } = await db
    .from('appointments')
    .select('*')
    .order('appointment_date', { ascending: true })
    .order('start_time', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch appointments' }, { status: 500 });
  }

  return NextResponse.json({ appointments: data });
}

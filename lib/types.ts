export interface BusinessSettings {
  id: string;
  business_name: string;
  working_days: number[];
  start_hour: number;
  end_hour: number;
  slot_duration_minutes: number;
}

export interface Appointment {
  id: string;
  customer_name: string;
  customer_phone: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'active' | 'cancelled' | 'completed' | 'no_show';
  google_event_id?: string;
  created_at: string;
}

export interface BlockedSlot {
  id: string;
  block_date: string;
  start_time: string;
  end_time: string;
  reason?: string;
}

export interface CreateAppointmentRequest {
  customerName: string;
  customerPhone: string;
  date: string;
  startTime: string;
}

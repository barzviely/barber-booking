import { parse, isToday, isBefore } from 'date-fns';
import { BusinessSettings, Appointment, BlockedSlot } from './types';

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function generateAllSlots(settings: BusinessSettings): string[] {
  const slots: string[] = [];
  const startMinutes = settings.start_hour * 60;
  const lastStartMinutes = settings.end_hour * 60 - settings.slot_duration_minutes;

  for (let minutes = startMinutes; minutes <= lastStartMinutes; minutes += settings.slot_duration_minutes) {
    slots.push(minutesToTime(minutes));
  }
  return slots;
}

function overlaps(slotStart: number, slotEnd: number, rangeStart: number, rangeEnd: number): boolean {
  return slotStart < rangeEnd && slotEnd > rangeStart;
}

function isSlotBooked(slot: string, appointments: Appointment[], duration: number): boolean {
  const slotStart = timeToMinutes(slot);
  const slotEnd = slotStart + duration;
  return appointments.some((a) =>
    overlaps(slotStart, slotEnd, timeToMinutes(a.start_time.slice(0, 5)), timeToMinutes(a.end_time.slice(0, 5)))
  );
}

function isSlotBlocked(slot: string, blockedSlots: BlockedSlot[], duration: number): boolean {
  const slotStart = timeToMinutes(slot);
  const slotEnd = slotStart + duration;
  return blockedSlots.some((b) =>
    overlaps(slotStart, slotEnd, timeToMinutes(b.start_time.slice(0, 5)), timeToMinutes(b.end_time.slice(0, 5)))
  );
}

function isSlotInPast(slot: string, date: string): boolean {
  if (!isToday(parse(date, 'yyyy-MM-dd', new Date()))) return false;
  const [hours, minutes] = slot.split(':').map(Number);
  const slotDate = new Date();
  slotDate.setHours(hours, minutes, 0, 0);
  return isBefore(slotDate, new Date());
}

export function computeAvailableSlots(
  date: string,
  settings: BusinessSettings,
  appointments: Appointment[],
  blockedSlots: BlockedSlot[]
): string[] {
  const dayOfWeek = parse(date, 'yyyy-MM-dd', new Date()).getDay();

  if (!settings.working_days.includes(dayOfWeek)) return [];

  return generateAllSlots(settings).filter(
    (slot) =>
      !isSlotBooked(slot, appointments, settings.slot_duration_minutes) &&
      !isSlotBlocked(slot, blockedSlots, settings.slot_duration_minutes) &&
      !isSlotInPast(slot, date)
  );
}

export function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const total = hours * 60 + mins + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

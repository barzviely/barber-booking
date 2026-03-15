import { google } from 'googleapis';

const TIMEZONE = 'Asia/Jerusalem';

function isGoogleCalendarConfigured(): boolean {
  return !!(
    process.env.GOOGLE_CLIENT_EMAIL &&
    process.env.GOOGLE_PRIVATE_KEY &&
    process.env.GOOGLE_CALENDAR_ID
  );
}

function getCalendarClient() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_CLIENT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/calendar'],
  });
  return google.calendar({ version: 'v3', auth });
}

export async function createCalendarEvent(params: {
  customerName: string;
  customerPhone: string;
  date: string;
  startTime: string;
  endTime: string;
}): Promise<string | null> {
  if (!isGoogleCalendarConfigured()) return null;

  try {
    const event = await getCalendarClient().events.insert({
      calendarId: process.env.GOOGLE_CALENDAR_ID!,
      requestBody: {
        summary: `תספורת - ${params.customerName}`,
        description: `טלפון: ${params.customerPhone}`,
        start: { dateTime: `${params.date}T${params.startTime}:00`, timeZone: TIMEZONE },
        end: { dateTime: `${params.date}T${params.endTime}:00`, timeZone: TIMEZONE },
      },
    });
    return event.data.id ?? null;
  } catch (error) {
    console.error('Google Calendar error (non-fatal):', error);
    return null;
  }
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  if (!isGoogleCalendarConfigured()) return;

  try {
    await getCalendarClient().events.delete({
      calendarId: process.env.GOOGLE_CALENDAR_ID!,
      eventId,
    });
  } catch (error) {
    console.error('Google Calendar delete error (non-fatal):', error);
  }
}

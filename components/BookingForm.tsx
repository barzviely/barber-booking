'use client';

import { useState } from 'react';
import { format, addDays, startOfDay, parse } from 'date-fns';
import { he } from 'date-fns/locale';

type Step = 'date' | 'time' | 'details' | 'success';

const WORKING_DAYS = [0, 1, 2, 3, 4];
const DAY_NAMES: Record<number, string> = { 0: 'ראשון', 1: 'שני', 2: 'שלישי', 3: 'רביעי', 4: 'חמישי' };

function generateDateOptions(): Date[] {
  const today = startOfDay(new Date());
  const dates: Date[] = [];
  for (let offset = 0; dates.length < 30 && offset < 60; offset++) {
    const date = addDays(today, offset);
    if (WORKING_DAYS.includes(date.getDay())) dates.push(date);
  }
  return dates;
}

export default function BookingForm() {
  const [step, setStep] = useState<Step>('date');
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const dateOptions = generateDateOptions();

  async function handleDateSelect(date: string) {
    setSelectedDate(date);
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/availability?date=${date}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAvailableSlots(data.availableSlots);
      setStep('time');
    } catch {
      setError('שגיאה בטעינת שעות פנויות. נסה שוב.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, customerPhone, date: selectedDate, startTime: selectedTime }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStep('success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg === 'This time slot is not available' ? 'השעה הזו כבר נתפסה. בחר שעה אחרת.' : 'שגיאה בקביעת התור. נסה שוב.');
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setStep('date');
    setSelectedDate('');
    setSelectedTime('');
    setCustomerName('');
    setCustomerPhone('');
    setAvailableSlots([]);
    setError('');
  }

  const parsedDate = selectedDate ? parse(selectedDate, 'yyyy-MM-dd', new Date()) : null;
  const formattedDate = parsedDate ? format(parsedDate, "EEEE, d בMMMM", { locale: he }) : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-700 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">✂️</div>
          <h1 className="text-2xl font-bold text-slate-800">קביעת תור לתספורת</h1>
          <p className="text-slate-500 text-sm mt-1">ראשון–חמישי | 10:00–20:00</p>
        </div>

        {step !== 'success' && (
          <div className="flex justify-center gap-2 mb-8">
            {(['date', 'time', 'details'] as const).map((s, i) => {
              const stepIndex = ['date', 'time', 'details'].indexOf(step);
              return (
                <div key={s} className={`h-2 rounded-full transition-all duration-300 ${s === step ? 'w-8 bg-slate-800' : i < stepIndex ? 'w-4 bg-slate-400' : 'w-4 bg-slate-200'}`} />
              );
            })}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm text-center">{error}</div>
        )}

        {step === 'date' && (
          <div>
            <h2 className="text-lg font-semibold text-slate-700 mb-4 text-center">בחר תאריך</h2>
            <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto">
              {dateOptions.map((date) => {
                const dateStr = format(date, 'yyyy-MM-dd');
                const isToday = format(new Date(), 'yyyy-MM-dd') === dateStr;
                return (
                  <button key={dateStr} onClick={() => handleDateSelect(dateStr)} disabled={loading}
                    className="p-3 rounded-xl border-2 border-slate-200 hover:border-slate-800 hover:bg-slate-50 transition-all text-right disabled:opacity-50">
                    <div className="font-semibold text-slate-800 text-sm">{isToday ? 'היום' : `יום ${DAY_NAMES[date.getDay()]}`}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{format(date, 'd/M/yyyy')}</div>
                  </button>
                );
              })}
            </div>
            {loading && <p className="text-center text-slate-500 mt-4 text-sm">טוען שעות...</p>}
          </div>
        )}

        {step === 'time' && (
          <div>
            <button onClick={() => setStep('date')} className="text-slate-500 hover:text-slate-800 text-sm mb-4">← חזור</button>
            <h2 className="text-lg font-semibold text-slate-700 mb-1 text-center">בחר שעה</h2>
            <p className="text-center text-slate-500 text-sm mb-4">{formattedDate}</p>
            {availableSlots.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-3">😔</div>
                <p className="text-slate-600">אין שעות פנויות ביום זה</p>
                <button onClick={() => setStep('date')} className="mt-4 text-slate-800 underline text-sm">בחר יום אחר</button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {availableSlots.map((slot) => (
                  <button key={slot} onClick={() => { setSelectedTime(slot); setStep('details'); }}
                    className="p-3 rounded-xl border-2 border-slate-200 hover:border-slate-800 hover:bg-slate-800 hover:text-white transition-all font-mono font-semibold text-slate-800">
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 'details' && (
          <form onSubmit={handleSubmit}>
            <button type="button" onClick={() => setStep('time')} className="text-slate-500 hover:text-slate-800 text-sm mb-4">← חזור</button>
            <h2 className="text-lg font-semibold text-slate-700 mb-1 text-center">פרטים אישיים</h2>
            <div className="bg-slate-50 rounded-lg p-3 mb-5 text-center">
              <p className="text-slate-600 text-sm">{formattedDate} בשעה <span className="font-bold text-slate-800">{selectedTime}</span></p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">שם מלא</label>
                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="ישראל ישראלי" required
                  className="w-full border-2 border-slate-200 rounded-xl p-3 focus:outline-none focus:border-slate-800 transition-colors" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">מספר טלפון</label>
                <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="050-1234567" required pattern="[0-9\-\+\s]{9,15}" dir="ltr"
                  className="w-full border-2 border-slate-200 rounded-xl p-3 focus:outline-none focus:border-slate-800 transition-colors" />
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full mt-6 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50">
              {loading ? 'שומר תור...' : 'קבע תור ✓'}
            </button>
          </form>
        )}

        {step === 'success' && (
          <div className="text-center py-4">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">התור נקבע בהצלחה!</h2>
            <p className="text-slate-600 mb-1">{formattedDate}</p>
            <p className="text-slate-600 mb-6">שעה <span className="font-bold text-slate-800">{selectedTime}</span></p>
            <div className="bg-slate-50 rounded-xl p-4 mb-6 text-sm text-slate-600">
              <p>📞 לביטול צור קשר עם הספר</p>
            </div>
            <button onClick={reset}
              className="w-full border-2 border-slate-800 text-slate-800 hover:bg-slate-800 hover:text-white font-semibold py-3 rounded-xl transition-colors">
              קבע תור נוסף
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

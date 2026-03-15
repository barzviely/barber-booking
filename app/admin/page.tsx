'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, parse } from 'date-fns';
import { he } from 'date-fns/locale';
import { Appointment, BlockedSlot } from '@/lib/types';

const STATUS_LABELS: Record<string, string> = { active: 'פעיל', cancelled: 'בוטל', completed: 'הגיע', no_show: 'לא הגיע' };
const STATUS_COLORS: Record<string, string> = { active: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800', completed: 'bg-blue-100 text-blue-800', no_show: 'bg-gray-100 text-gray-800' };

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'appointments' | 'blocked'>('appointments');
  const [blockDate, setBlockDate] = useState('');
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockReason, setBlockReason] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [apptRes, blockedRes] = await Promise.all([
      fetch('/api/appointments', { headers: { 'x-admin-password': password } }),
      fetch('/api/admin/blocked-slots', { headers: { 'x-admin-password': password } }),
    ]);
    const apptData = await apptRes.json();
    const blockedData = await blockedRes.json();
    setAppointments(apptData.appointments ?? []);
    setBlockedSlots(blockedData.blockedSlots ?? []);
    setLoading(false);
  }, [password]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await fetch('/api/appointments', { headers: { 'x-admin-password': password } });
    if (!res.ok) { setError('סיסמה שגויה'); setLoading(false); return; }
    setAuthenticated(true);
    setLoading(false);
  }

  useEffect(() => { if (authenticated) loadData(); }, [authenticated, loadData]);

  async function cancelAppointment(id: string) {
    if (!confirm('לבטל את התור?')) return;
    await fetch(`/api/appointments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    loadData();
  }

  async function addBlockedSlot(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/blocked-slots', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
      body: JSON.stringify({ blockDate, startTime: blockStart, endTime: blockEnd, reason: blockReason }),
    });
    setBlockDate(''); setBlockStart(''); setBlockEnd(''); setBlockReason('');
    loadData();
  }

  async function removeBlockedSlot(id: string) {
    await fetch(`/api/admin/blocked-slots?id=${id}`, { method: 'DELETE', headers: { 'x-admin-password': password } });
    loadData();
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🔐</div>
            <h1 className="text-xl font-bold text-slate-800">כניסה לניהול</h1>
          </div>
          <form onSubmit={login} className="space-y-4">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="סיסמה" required
              className="w-full border-2 border-slate-200 rounded-xl p-3 focus:outline-none focus:border-slate-800" />
            {error && <p className="text-red-600 text-sm text-center">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-slate-800 text-white font-semibold py-3 rounded-xl hover:bg-slate-700 transition-colors disabled:opacity-50">
              {loading ? 'מתחבר...' : 'כניסה'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activeAppointments = appointments.filter((a) => a.status === 'active');
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayCount = activeAppointments.filter((a) => a.appointment_date === todayStr).length;

  return (
    <div className="min-h-screen bg-slate-100" dir="rtl">
      <header className="bg-slate-800 text-white p-4 shadow">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">✂️ ניהול תורים</h1>
          <div className="text-sm text-slate-300">היום: {todayCount} תורים</div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4">
        <div className="flex gap-2 mb-6">
          <button onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'appointments' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
            תורים ({activeAppointments.length})
          </button>
          <button onClick={() => setActiveTab('blocked')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'blocked' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
            חסימות ({blockedSlots.length})
          </button>
          <button onClick={loadData} className="mr-auto px-4 py-2 bg-white text-slate-600 rounded-lg hover:bg-slate-50 text-sm">
            🔄 רענן
          </button>
        </div>

        {activeTab === 'appointments' && (
          <div className="space-y-3">
            {activeAppointments.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-slate-500">אין תורים פעילים</div>
            ) : (
              activeAppointments.map((appt) => (
                <div key={appt.id} className="bg-white rounded-xl p-4 shadow-sm flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-slate-800">{appt.customer_name}</div>
                    <div className="text-slate-500 text-sm">{appt.customer_phone}</div>
                    <div className="text-slate-600 text-sm mt-1">
                      {format(parse(appt.appointment_date, 'yyyy-MM-dd', new Date()), "EEEE d/M", { locale: he })} | {appt.start_time.slice(0, 5)}–{appt.end_time.slice(0, 5)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${STATUS_COLORS[appt.status]}`}>{STATUS_LABELS[appt.status]}</span>
                    <button onClick={() => cancelAppointment(appt.id)} className="text-red-500 hover:text-red-700 text-sm">ביטול</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'blocked' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-3">חסום שעות</h3>
              <form onSubmit={addBlockedSlot} className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-sm text-slate-600 block mb-1">תאריך</label>
                  <input type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} required
                    className="w-full border-2 border-slate-200 rounded-lg p-2 focus:outline-none focus:border-slate-800" />
                </div>
                <div>
                  <label className="text-sm text-slate-600 block mb-1">משעה</label>
                  <input type="time" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} required
                    className="w-full border-2 border-slate-200 rounded-lg p-2 focus:outline-none focus:border-slate-800" />
                </div>
                <div>
                  <label className="text-sm text-slate-600 block mb-1">עד שעה</label>
                  <input type="time" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} required
                    className="w-full border-2 border-slate-200 rounded-lg p-2 focus:outline-none focus:border-slate-800" />
                </div>
                <div className="col-span-2">
                  <label className="text-sm text-slate-600 block mb-1">סיבה (אופציונלי)</label>
                  <input type="text" value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="הפסקה, פגישה..."
                    className="w-full border-2 border-slate-200 rounded-lg p-2 focus:outline-none focus:border-slate-800" />
                </div>
                <button type="submit" className="col-span-2 bg-slate-800 text-white font-semibold py-2 rounded-lg hover:bg-slate-700 transition-colors">
                  חסום שעות
                </button>
              </form>
            </div>

            {blockedSlots.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-slate-500">אין חסימות פעילות</div>
            ) : (
              blockedSlots.map((block) => (
                <div key={block.id} className="bg-white rounded-xl p-4 shadow-sm flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-slate-800">
                      {format(parse(block.block_date, 'yyyy-MM-dd', new Date()), "EEEE d/M", { locale: he })}
                    </div>
                    <div className="text-slate-600 text-sm">{block.start_time.slice(0, 5)}–{block.end_time.slice(0, 5)}</div>
                    {block.reason && <div className="text-slate-400 text-xs mt-0.5">{block.reason}</div>}
                  </div>
                  <button onClick={() => removeBlockedSlot(block.id)} className="text-red-500 hover:text-red-700 text-sm">הסר</button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

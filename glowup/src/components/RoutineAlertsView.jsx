import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Circle,
  Clock,
  CalendarPlus,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  ScanFace,
  RotateCcw,
  Wand2,
  Camera,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../data/rukshanProfile';
import {
  downloadRoutineCalendarICS,
  fireRoutineNotification,
  getNotificationPermission,
  requestNotificationAccess,
} from '../utils/notifications';

const PERIOD_ORDER = ['AM', 'Day', 'PM', 'Weekly'];

export default function RoutineAlertsView({
  routines,
  setRoutines,
  routinePlanMeta,
  onResetDefaultRoutine,
  onOpenScanModal,
  completedIds,
  onToggleComplete,
  onTriggerBanner,
}) {
  const todayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  const [selectedDay, setSelectedDay] = useState(todayShort);
  const [onlyPriority, setOnlyPriority] = useState(false);
  const [perm, setPerm] = useState(getNotificationPermission());
  const [showAdd, setShowAdd] = useState(false);
  const [newTask, setNewTask] = useState({
    time: '19:00',
    period: 'PM',
    title: '',
    detail: '',
    category: 'Custom',
  });

  const dayRoutinesAll = routines
    .filter((r) => r.days.includes(selectedDay))
    .sort((a, b) => a.time.localeCompare(b.time));

  const dayRoutines = onlyPriority
    ? dayRoutinesAll.filter((r) => r.priority === 'critical' || r.priority === 'focus')
    : dayRoutinesAll;

  const doneCount = dayRoutinesAll.filter((r) => completedIds.includes(r.id)).length;
  const pct = dayRoutinesAll.length ? Math.round((doneCount / dayRoutinesAll.length) * 100) : 0;

  const handleEnableNotif = async () => {
    const res = await requestNotificationAccess();
    setPerm(res);
    if (res === 'granted') {
      fireRoutineNotification('Alerts Active', 'APEX will remind you at each routine time while open.');
      onTriggerBanner('Notifications enabled! You will get timely alerts for every habit.');
    } else {
      onTriggerBanner('Browser blocked OS alerts — use "Export Phone Alarms (.ics)" for guaranteed Redmi alerts.');
    }
  };

  const handleTestAlert = () => {
    fireRoutineNotification(
      'Cold Splash + Water Check',
      'Time for your scheduled glow-up step! Consistency beats perfection.'
    );
    onTriggerBanner('Test alert fired! Audio chime + notification triggered.');
  };

  const updateRoutineField = (id, patch) => {
    setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const deleteRoutine = (id) => {
    setRoutines((prev) => prev.filter((r) => r.id !== id));
  };

  const handleAddRoutine = (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    setRoutines((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        time: newTask.time,
        period: newTask.period,
        days: [...DAYS_OF_WEEK],
        title: newTask.title.trim(),
        detail: newTask.detail.trim() || 'Custom daily glow-up habit.',
        category: newTask.category || 'Custom',
        notifyEnabled: true,
      },
    ]);
    setNewTask({ time: '19:00', period: 'PM', title: '', detail: '', category: 'Custom' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-5">
      {/* Notification Command Center */}
      <div className="glass-card-gold rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-semibold flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" /> Timed Routine Notification Engine
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              7-Day Colombo Schedule &amp; Smart Reminders
            </h2>
            <p className="text-xs text-slate-300/80 mt-0.5">
              Live browser alerts + audio chime while open, plus 1-tap phone Calendar export so your Redmi buzzes even with Chrome closed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleEnableNotif}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                perm === 'granted'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-[#D6B26E] text-[#090C11] hover:bg-[#E2C285]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {perm === 'granted' ? 'Alerts Enabled ✓' : 'Enable Notifications'}
            </button>
            <button
              onClick={handleTestAlert}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Test Alert
            </button>
            <button
              onClick={() => {
                downloadRoutineCalendarICS(routines);
                onTriggerBanner('Downloaded APEX_Rukshan_Routine_Alerts.ics — open it on your phone to add native alarms!');
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2EE6A6]/15 hover:bg-[#2EE6A6]/25 border border-[#2EE6A6]/35 text-xs font-semibold text-[#2EE6A6] cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" /> Export Phone Alarms (.ics)
            </button>
          </div>
        </div>
      </div>

      {/* Face-Scan Personalized Plan Banner */}
      <div className="glass-card rounded-2xl p-4 border border-[#2EE6A6]/30 bg-gradient-to-r from-[#0C151B] via-[#0D111A] to-[#17130C]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#2EE6A6] font-bold">
                <Wand2 className="w-3.5 h-3.5" />
                {routinePlanMeta ? 'Face-Scan Adaptive Routine Active' : 'Standard Baseline Routine'}
              </span>
              {routinePlanMeta && (
                <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-[10px] font-mono-num text-slate-300">
                  Built from: {routinePlanMeta.scanLabel} ({routinePlanMeta.scanOverall?.toFixed?.(1) ?? '—'}/10)
                </span>
              )}
            </div>

            {routinePlanMeta ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {routinePlanMeta.topPriorities.map((p) => (
                  <span
                    key={p.key}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      p.rank <= 2
                        ? 'bg-[#D6B26E]/15 border-[#D6B26E]/40 text-[#F5DFAF]'
                        : 'bg-sky-500/15 border-sky-400/30 text-sky-200'
                    }`}
                  >
                    <span>#{p.rank} {p.label}</span>
                    <span className="font-mono-num opacity-85">
                      {p.score.toFixed(1)} → {p.target.toFixed(1)}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-1">
                Scan your face in the Face Scan tab to automatically customize every AM, midday &amp; PM step for your exact features.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {routinePlanMeta && (
              <button
                onClick={() => setOnlyPriority((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  onlyPriority
                    ? 'bg-[#D6B26E] text-[#090C11] border-[#D6B26E]'
                    : 'bg-white/[0.05] text-slate-200 border-white/10 hover:bg-white/10'
                }`}
              >
                {onlyPriority ? 'Showing Priority Fixes Only' : 'Filter: Priority Fixes'}
              </button>
            )}
            <button
              onClick={onOpenScanModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2EE6A6]/15 hover:bg-[#2EE6A6]/25 border border-[#2EE6A6]/35 text-xs font-bold text-[#2EE6A6] cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" /> Take / Choose Photo to Rebuild
            </button>
            {routinePlanMeta && (
              <button
                onClick={onResetDefaultRoutine}
                title="Restore baseline schedule"
                className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 7-Day Tabs + Progress Bar */}
      <div className="glass-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {DAYS_OF_WEEK.map((d) => {
              const isToday = d === todayShort;
              const isSel = d === selectedDay;
              return (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer relative ${
                    isSel
                      ? 'bg-[#D6B26E] text-[#090C11]'
                      : 'bg-white/[0.04] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {d}
                  {isToday && (
                    <span
                      className={`block text-[9px] font-semibold ${
                        isSel ? 'text-[#090C11]/80' : 'text-[#2EE6A6]'
                      }`}
                    >
                      TODAY
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowAdd((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
        </div>

        {/* Add Task Form */}
        {showAdd && (
          <form
            onSubmit={handleAddRoutine}
            className="mt-4 p-3.5 rounded-xl bg-[#090D14] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <input
              type="time"
              value={newTask.time}
              onChange={(e) => setNewTask((p) => ({ ...p, time: e.target.value }))}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
            />
            <select
              value={newTask.period}
              onChange={(e) => setNewTask((p) => ({ ...p, period: e.target.value }))}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
            >
              {PERIOD_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Routine task title (e.g. Conditioner wash)"
              value={newTask.title}
              onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
              className="sm:col-span-4 px-3 py-2 rounded-lg bg-black/50 border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
            <input
              type="text"
              placeholder="Short details..."
              value={newTask.detail}
              onChange={(e) => setNewTask((p) => ({ ...p, detail: e.target.value }))}
              className="sm:col-span-3 px-3 py-2 rounded-lg bg-black/50 border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="sm:col-span-1 px-3 py-2 rounded-lg bg-[#2EE6A6] text-[#07090D] font-bold text-xs cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        {/* Day Completion Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium">
              {selectedDay} Execution ({doneCount}/{dayRoutinesAll.length} steps)
            </span>
            <span className="font-mono-num font-bold text-[#2EE6A6]">{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D6B26E] to-[#2EE6A6] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Grouped Routine Cards */}
      {PERIOD_ORDER.map((period) => {
        const items = dayRoutines.filter((r) => r.period === period);
        if (items.length === 0) return null;
        return (
          <div key={period} className="space-y-2.5">
            <div className="flex items-center gap-2 px-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D6B26E]" />
              <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-slate-300">
                {period === 'AM'
                  ? 'Morning Protocol (6:20 – 6:55 AM)'
                  : period === 'Day'
                  ? 'Office & Pre-Workout'
                  : period === 'PM'
                  ? 'Evening Recovery & Sleep Lock'
                  : `${selectedDay} Special Reset`}
              </h3>
            </div>

            <div className="space-y-2">
              {items.map((item) => {
                const done = completedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`glass-card rounded-xl p-3.5 transition ${
                      done ? 'border-[#2EE6A6]/35 opacity-80' : 'hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => onToggleComplete(item.id)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={`Mark ${item.title} complete`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[#2EE6A6]" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500 hover:text-[#D6B26E]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-bold ${
                              done ? 'line-through text-slate-400' : 'text-white'
                            }`}
                          >
                            {item.title}
                          </span>
                          {item.priority === 'critical' && (
                            <span className="px-2 py-0.5 rounded-md bg-[#D6B26E]/20 border border-[#D6B26E]/40 text-[10px] font-bold uppercase tracking-wider text-[#F5DFAF]">
                              Priority Fix
                            </span>
                          )}
                          {item.priority === 'focus' && (
                            <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                              Scan Focus
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-semibold text-[#D6B26E]">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.detail}</p>
                        {item.whyForThisFace && (
                          <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2EE6A6]/[0.07] border border-[#2EE6A6]/20 text-[11px] text-[#B8F5DF]">
                            <Wand2 className="w-3 h-3 shrink-0 text-[#2EE6A6]" />
                            <span>{item.whyForThisFace}</span>
                          </div>
                        )}
                        {(item.id === 'scan-sun-reset' || /re-scan/i.test(item.title)) && (
                          <div className="mt-2">
                            <button
                              onClick={onOpenScanModal}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] text-[11px] font-bold cursor-pointer transition"
                            >
                              <ScanFace className="w-3.5 h-3.5" />
                              Take or Choose Weekly Scan Photo Now
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Time Picker + Bell Toggle */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#090D14] border border-white/10 text-[11px] font-mono-num text-slate-200">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <input
                            type="time"
                            value={item.time}
                            onChange={(e) => updateRoutineField(item.id, { time: e.target.value })}
                            className="bg-transparent focus:outline-none w-[62px] text-[11px]"
                          />
                        </label>
                        <button
                          onClick={() =>
                            updateRoutineField(item.id, { notifyEnabled: !item.notifyEnabled })
                          }
                          title={item.notifyEnabled ? 'Notification ON' : 'Notification OFF'}
                          className={`p-1.5 rounded-lg border cursor-pointer transition ${
                            item.notifyEnabled
                              ? 'bg-[#2EE6A6]/15 border-[#2EE6A6]/35 text-[#2EE6A6]'
                              : 'bg-white/5 border-white/10 text-slate-500'
                          }`}
                        >
                          {item.notifyEnabled ? (
                            <Bell className="w-3.5 h-3.5" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {item.id.startsWith('custom-') && (
                          <button
                            onClick={() => deleteRoutine(item.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Circle,
  Clock,
  CalendarPlus,
  Plus,
  Trash2,
  Volume2,
  Camera,
  RotateCcw,
} from 'lucide-react';
import { DAYS_OF_WEEK } from '../data/rukshanProfile';
import {
  downloadRoutineCalendarICS,
  fireRoutineNotification,
  getNotificationPermission,
  requestNotificationAccess,
} from '../utils/notifications';
import { getT } from '../i18n/translations';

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
  lang = 'en',
}) {
  const t = getT(lang);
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
      onTriggerBanner(
        lang === 'si'
          ? 'මතක් කිරීම් සක්‍රීය කළා! නියමිත වෙලාවට දැනුම්දීම් ලැබේ.'
          : 'Notifications enabled for your scheduled routine.'
      );
    } else {
      onTriggerBanner(
        lang === 'si'
          ? 'බ්‍රවුසරය අවසර නොදුන්නොත් "දුරකථන Alarm (.ics)" භාවිතා කරන්න.'
          : 'Browser blocked alerts — use "Phone alarms (.ics)" for native Redmi reminders.'
      );
    }
  };

  const handleTestAlert = () => {
    fireRoutineNotification('Routine Check', 'Time for your scheduled step.');
    onTriggerBanner(lang === 'si' ? 'පරීක්ෂණ මතක් කිරීම නිකුත් කළා.' : 'Test alert triggered.');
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
        detail: newTask.detail.trim() || (lang === 'si' ? 'අතින් එක් කළ කාර්යයකි.' : 'Custom daily habit.'),
        category: lang === 'si' ? 'අතින් එක් කළ' : 'Custom',
        notifyEnabled: true,
      },
    ]);
    setNewTask({ time: '19:00', period: 'PM', title: '', detail: '', category: 'Custom' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      {/* Header + Alert Actions */}
      <div className="surface rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">{t.routine.title}</h1>
            <p className="text-xs text-[#8E8E98] mt-0.5">{t.routine.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleEnableNotif}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                perm === 'granted'
                  ? 'bg-[#1D1D22] text-[#34D399] border border-[#34D399]/35'
                  : 'bg-[#FAFAFA] text-[#0B0B0D] hover:bg-[#E4E4E7]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {perm === 'granted' ? t.routine.alertsOn : t.routine.enableAlerts}
            </button>
            <button
              onClick={handleTestAlert}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-xs font-medium text-[#E4E4E7] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> {t.routine.testAlert}
            </button>
            <button
              onClick={() => {
                downloadRoutineCalendarICS(routines);
                onTriggerBanner(
                  lang === 'si'
                    ? 'APEX_Rukshan_Routine_Alerts.ics බාගත විය — දුරකථන Calendar එකේ විවෘත කරන්න.'
                    : 'Downloaded APEX_Rukshan_Routine_Alerts.ics — open it to add phone calendar alarms.'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-xs font-medium text-white cursor-pointer"
            >
              <CalendarPlus className="w-3.5 h-3.5" /> {t.routine.exportICS}
            </button>
          </div>
        </div>

        {/* Face-Scan Active Plan Strip */}
        <div className="mt-4 pt-4 border-t border-[#24242A] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-white">
                {routinePlanMeta ? t.routine.planActive : t.routine.planDefault}
              </span>
              {routinePlanMeta && (
                <span className="text-[#8E8E98] font-mono-num">
                  · {t.routine.builtFrom} {routinePlanMeta.scanLabel} (
                  {routinePlanMeta.scanOverall?.toFixed?.(1) ?? '—'})
                </span>
              )}
            </div>
            {routinePlanMeta?.topPriorities && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {routinePlanMeta.topPriorities.map((p) => (
                  <span
                    key={p.key}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#1B1B20] border border-[#2B2B33] text-[11px] text-[#E4E4E7]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E5A95E]" />
                    <span>{t.metrics[p.key]?.label || p.label}</span>
                    <span className="font-mono-num text-[#8E8E98]">
                      {p.score.toFixed(1)} → {p.target.toFixed(1)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {routinePlanMeta && (
              <button
                onClick={() => setOnlyPriority((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  onlyPriority
                    ? 'bg-[#FAFAFA] text-[#0B0B0D] border-[#FAFAFA]'
                    : 'bg-[#1B1B20] text-[#D4D4D8] border-[#2C2C34] hover:bg-[#25252C]'
                }`}
              >
                {onlyPriority ? t.routine.filterAll : t.routine.filterPriority}
              </button>
            )}
            <button
              onClick={onOpenScanModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B1B20] hover:bg-[#25252C] border border-[#2C2C34] text-xs font-medium text-white cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" /> {t.routine.rebuildBtn}
            </button>
            {routinePlanMeta && (
              <button
                onClick={onResetDefaultRoutine}
                title={t.routine.resetBtn}
                className="p-1.5 rounded-lg bg-[#1B1B20] hover:bg-[#25252C] border border-[#2C2C34] text-[#8E8E98] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Day Tabs + Progress */}
      <div className="surface rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {DAYS_OF_WEEK.map((d) => {
              const isToday = d === todayShort;
              const isSel = d === selectedDay;
              return (
                <button
                  key={d}
                  onClick={() => setSelectedDay(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    isSel
                      ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold'
                      : 'text-[#9898A3] hover:text-white hover:bg-[#1D1D22]'
                  }`}
                >
                  <span>{t.days[d]}</span>
                  {isToday && (
                    <span
                      className={`ml-1.5 inline-block w-1.5 h-1.5 rounded-full align-middle ${
                        isSel ? 'bg-[#0B0B0D]' : 'bg-[#34D399]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t.routine.addTask}
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={handleAddRoutine}
            className="mt-3.5 pt-3.5 border-t border-[#24242A] grid grid-cols-1 sm:grid-cols-12 gap-2"
          >
            <input
              type="time"
              value={newTask.time}
              onChange={(e) => setNewTask((p) => ({ ...p, time: e.target.value }))}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
            />
            <select
              value={newTask.period}
              onChange={(e) => setNewTask((p) => ({ ...p, period: e.target.value }))}
              className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
            >
              {PERIOD_ORDER.map((p) => (
                <option key={p} value={p}>
                  {t.routine.periods[p]}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder={t.routine.taskPlaceholder}
              value={newTask.title}
              onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
              className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white placeholder:text-[#52525B]"
            />
            <input
              type="text"
              placeholder={t.routine.detailPlaceholder}
              value={newTask.detail}
              onChange={(e) => setNewTask((p) => ({ ...p, detail: e.target.value }))}
              className="sm:col-span-3 px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white placeholder:text-[#52525B]"
            />
            <button
              type="submit"
              className="sm:col-span-1 px-3 py-2 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] font-semibold text-xs cursor-pointer"
            >
              {t.routine.save}
            </button>
          </form>
        )}

        <div className="mt-3.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#9898A3]">
              {t.days[selectedDay]} · {t.routine.completedOf(doneCount, dayRoutinesAll.length)}
            </span>
            <span className="font-mono-num font-medium text-white">{pct}%</span>
          </div>
          <div className="h-1 rounded-full bg-[#24242A] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#FAFAFA] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Grouped Clean Checklist */}
      {PERIOD_ORDER.map((period) => {
        const items = dayRoutines.filter((r) => r.period === period);
        if (items.length === 0) return null;
        return (
          <div key={period} className="surface rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#24242A] bg-[#111114] text-xs font-semibold text-[#9898A3]">
              {t.routine.periods[period]}
            </div>

            <div className="divide-y divide-[#222228]">
              {items.map((item) => {
                const done = completedIds.includes(item.id);
                return (
                  <div key={item.id} className={`p-4 transition ${done ? 'opacity-60' : ''}`}>
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => onToggleComplete(item.id)}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        aria-label={`Complete ${item.title}`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[#34D399]" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#52525B] hover:text-white" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              done ? 'line-through text-[#71717A]' : 'text-white'
                            }`}
                          >
                            {item.title}
                          </span>
                          {item.priority === 'critical' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E5A95E]/15 text-[#E5A95E] text-[10px] font-semibold">
                              {t.routine.priorityFix}
                            </span>
                          )}
                          {item.priority === 'focus' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#27272F] text-[#D4D4D8] text-[10px] font-medium">
                              {t.routine.scanFocus}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9898A3] mt-1 leading-relaxed">{item.detail}</p>
                        {item.whyForThisFace && (
                          <p className="text-[11px] text-[#34D399]/90 mt-1.5">{item.whyForThisFace}</p>
                        )}
                        {(item.id === 'scan-sun-reset' || /re-scan|ස්කෑන්/i.test(item.title)) && (
                          <div className="mt-2.5">
                            <button
                              onClick={onOpenScanModal}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              {t.routine.takeWeeklyPhotoBtn}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-[11px] font-mono-num text-[#D4D4D8]">
                          <Clock className="w-3 h-3 text-[#71717A]" />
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
                          className={`p-1.5 rounded-lg border cursor-pointer transition ${
                            item.notifyEnabled
                              ? 'bg-[#1D1D22] border-[#2E2E36] text-white'
                              : 'bg-transparent border-[#24242A] text-[#52525B]'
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
                            className="p-1.5 rounded-lg text-[#71717A] hover:text-[#F87171] cursor-pointer"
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

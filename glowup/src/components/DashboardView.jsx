import React from 'react';
import {
  ScanFace,
  Bell,
  Droplets,
  Flame,
  AlertTriangle,
  CheckCircle2,
  Circle,
  ArrowRight,
  Sparkles,
  BookOpen,
  Moon,
} from 'lucide-react';
import RadarSpiderChart from './RadarSpiderChart';
import { RUKSHAN_PROFILE } from '../data/rukshanProfile';

const DIARY_CHECKS = [
  { key: 'wokeOnTime', label: 'Woke on time (6:20 AM)' },
  { key: 'officeByNine', label: 'Office by 9:00 AM' },
  { key: 'workoutDone', label: 'Workout (full or 20m short)' },
  { key: 'rsdOrLearning', label: 'R.S.D. / Job / Skill push' },
];

export default function DashboardView({
  scans,
  routines,
  routinePlanMeta,
  completedIds,
  fuel,
  setFuel,
  diary,
  setDiary,
  onOpenScanModal,
  onNavigate,
}) {
  const latestScan = scans[scans.length - 1];
  const prevScan = scans.length > 1 ? scans[scans.length - 2] : null;
  const delta =
    latestScan && prevScan ? +(latestScan.overall - prevScan.overall).toFixed(1) : null;

  const todayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  const todayRoutines = routines
    .filter((r) => r.days.includes(todayShort))
    .sort((a, b) => a.time.localeCompare(b.time));
  const doneToday = todayRoutines.filter((r) => completedIds.includes(r.id)).length;
  const routinePct = todayRoutines.length ? Math.round((doneToday / todayRoutines.length) * 100) : 0;

  // Next upcoming alert for today
  const now = new Date();
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const nextRoutine =
    todayRoutines.find((r) => r.time >= nowHHMM && !completedIds.includes(r.id)) ||
    todayRoutines.find((r) => !completedIds.includes(r.id)) ||
    todayRoutines[0];

  const proteinTotal = (fuel.proteinLog || []).reduce((s, x) => s + (x.protein || 0), 0);
  const waterPct = Math.min(100, Math.round((fuel.waterMl / RUKSHAN_PROFILE.waterTargetMl) * 100));
  const proteinPct = Math.min(100, Math.round((proteinTotal / RUKSHAN_PROFILE.proteinTargetG) * 100));
  const diaryScore = DIARY_CHECKS.filter((c) => diary[c.key]).length;

  return (
    <div className="space-y-5">
      {/* Hero Biometric Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card-gold rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#D6B26E] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> APEX Command Center • {RUKSHAN_PROFILE.name}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[11px] text-slate-300 font-mono-num">
                {RUKSHAN_PROFILE.weightKg}kg → {RUKSHAN_PROFILE.targetWeightKg}kg • {RUKSHAN_PROFILE.height}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-6">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Current Face Score
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-5xl font-extrabold text-white font-mono-num">
                    {latestScan?.overall?.toFixed(1) ?? '—'}
                  </span>
                  {delta != null && (
                    <span
                      className={`text-sm font-bold font-mono-num px-2 py-0.5 rounded-md ${
                        delta >= 0
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {delta >= 0 ? `+${delta}` : delta} wk
                    </span>
                  )}
                </div>
              </div>

              <div className="border-l border-white/10 pl-6">
                <div className="text-[11px] uppercase tracking-wider text-[#D6B26E]">
                  Real Potential
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-4xl font-extrabold text-[#F5DFAF] font-mono-num">
                    {latestScan?.potential?.toFixed(1) ?? '8.7'}
                  </span>
                  <span className="text-xs text-[#D6B26E]/70 font-mono-num">/10</span>
                </div>
              </div>
            </div>

            {/* Active Face-Scan Routine Priority Chips */}
            {routinePlanMeta?.topPriorities?.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mr-1">
                  Routine Targeting:
                </span>
                {routinePlanMeta.topPriorities.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => onNavigate('routine')}
                    className="px-2.5 py-0.5 rounded-full bg-[#D6B26E]/15 border border-[#D6B26E]/35 text-[11px] font-semibold text-[#F5DFAF] hover:bg-[#D6B26E]/25 cursor-pointer transition"
                  >
                    #{p.rank} {p.label} ({p.score.toFixed(1)})
                  </button>
                ))}
              </div>
            )}

            {/* Next Timed Reminder Strip */}
            {nextRoutine && (
              <div className="mt-5 rounded-xl bg-black/40 border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#2EE6A6]/15 border border-[#2EE6A6]/30 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 text-[#2EE6A6]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-[#2EE6A6] font-bold">
                      Next Routine Alert • {nextRoutine.time}
                    </div>
                    <div className="text-xs sm:text-sm font-semibold text-white truncate">
                      {nextRoutine.title}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('routine')}
                  className="text-xs font-bold text-[#D6B26E] hover:underline shrink-0 cursor-pointer flex items-center gap-1"
                >
                  Schedule <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              onClick={onOpenScanModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] font-bold text-xs sm:text-sm cursor-pointer transition"
            >
              <ScanFace className="w-4 h-4" /> Take / Choose Face Photo
            </button>
            <button
              onClick={() => onNavigate('workout')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-semibold text-xs sm:text-sm cursor-pointer transition"
            >
              Log Workout &amp; Fuel
            </button>
          </div>
        </div>

        {/* Mini Dual-Layer Spider Preview */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              This Week vs Last Week
            </span>
            <button
              onClick={() => onNavigate('scan')}
              className="text-[11px] text-[#2EE6A6] hover:underline cursor-pointer"
            >
              Full Breakdown →
            </button>
          </div>
          {latestScan && (
            <RadarSpiderChart
              currentScores={latestScan.scores}
              previousScores={prevScan?.scores || null}
              potentialScores={latestScan.potentialScores}
              showPotential={false}
              compact
            />
          )}
        </div>
      </div>

      {/* Live Quick-Action Targets Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Water */}
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-sky-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Droplets className="w-4 h-4" /> Water
            </span>
            <span className="font-mono-num">{waterPct}%</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono-num mt-1.5">
            {(fuel.waterMl / 1000).toFixed(2)}L{' '}
            <span className="text-xs font-normal text-slate-500">/ 3.0L</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-2 overflow-hidden">
            <div className="h-full bg-sky-400 rounded-full" style={{ width: `${waterPct}%` }} />
          </div>
          <button
            onClick={() => setFuel((f) => ({ ...f, waterMl: Math.min(6000, f.waterMl + 250) }))}
            className="mt-3 w-full py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-xs font-bold text-sky-200 cursor-pointer"
          >
            + 1 Glass (250ml)
          </button>
        </div>

        {/* Protein */}
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#2EE6A6] font-bold">
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4" /> Protein
            </span>
            <span className="font-mono-num">{proteinPct}%</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono-num mt-1.5">
            {proteinTotal}g <span className="text-xs font-normal text-slate-500">/ 110g</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-2 overflow-hidden">
            <div className="h-full bg-[#2EE6A6] rounded-full" style={{ width: `${proteinPct}%` }} />
          </div>
          <button
            onClick={() => onNavigate('workout')}
            className="mt-3 w-full py-1.5 rounded-lg bg-[#2EE6A6]/15 hover:bg-[#2EE6A6]/25 border border-[#2EE6A6]/25 text-xs font-bold text-[#2EE6A6] cursor-pointer"
          >
            + Log SL Food
          </button>
        </div>

        {/* Sugar Guard */}
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-[#D6B26E] font-bold">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" /> Sugar Guard
            </span>
            <span className="font-mono-num">
              {fuel.sugarSpoons <= RUKSHAN_PROFILE.sugarLimitSpoons ? 'OK' : 'HIGH'}
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono-num mt-1.5">
            {fuel.sugarSpoons} <span className="text-xs font-normal text-slate-500">/ ≤4 spn</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                fuel.sugarSpoons > RUKSHAN_PROFILE.sugarLimitSpoons ? 'bg-rose-400' : 'bg-[#D6B26E]'
              }`}
              style={{ width: `${Math.min(100, (fuel.sugarSpoons / 8) * 100)}%` }}
            />
          </div>
          <button
            onClick={() => setFuel((f) => ({ ...f, sugarSpoons: f.sugarSpoons + 1 }))}
            className="mt-3 w-full py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            +1 Sugar Spoon
          </button>
        </div>

        {/* Routine Progress */}
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
            <span>{todayShort} Routine</span>
            <span className="font-mono-num text-[#2EE6A6]">{routinePct}%</span>
          </div>
          <div className="text-2xl font-extrabold text-white font-mono-num mt-1.5">
            {doneToday} <span className="text-xs font-normal text-slate-500">/ {todayRoutines.length}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#D6B26E] to-[#2EE6A6] rounded-full"
              style={{ width: `${routinePct}%` }}
            />
          </div>
          <button
            onClick={() => onNavigate('routine')}
            className="mt-3 w-full py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Open Checklist
          </button>
        </div>
      </div>

      {/* Daily 4-Point Zuko Discipline Diary */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D6B26E]" />
              5-Minute Night Diary (3/4 = Good Day • Never Zero)
            </h3>
            <p className="text-xs text-slate-400">
              Discipline fixes the tired eyes, lateness &amp; money leaks faster than any product.
            </p>
          </div>
          <div className="px-3 py-1 rounded-xl bg-[#2EE6A6]/15 border border-[#2EE6A6]/30 text-sm font-extrabold text-[#2EE6A6] font-mono-num">
            {diaryScore} / 4
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {DIARY_CHECKS.map((item) => {
            const checked = !!diary[item.key];
            return (
              <button
                key={item.key}
                onClick={() => setDiary((d) => ({ ...d, [item.key]: !d[item.key] }))}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition cursor-pointer ${
                  checked
                    ? 'bg-[#2EE6A6]/10 border-[#2EE6A6]/40 text-white'
                    : 'bg-[#090D14] border-white/[0.07] text-slate-300 hover:border-white/20'
                }`}
              >
                {checked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#2EE6A6] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                )}
                <span className="text-xs font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3.5">
          <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#090D14] border border-white/[0.07] text-xs text-slate-300 cursor-pointer">
            <span className="flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-sky-400" /> Phone away from bed
            </span>
            <input
              type="checkbox"
              checked={!!diary.phoneAway}
              onChange={(e) => setDiary((d) => ({ ...d, phoneAway: e.target.checked }))}
              className="accent-[#2EE6A6]"
            />
          </label>
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#090D14] border border-white/[0.07] text-xs text-slate-300">
            <span>Sleep last night (hrs)</span>
            <input
              type="number"
              step="0.5"
              min="2"
              max="12"
              value={diary.sleepHours}
              onChange={(e) => setDiary((d) => ({ ...d, sleepHours: e.target.value }))}
              className="w-16 text-right bg-black/50 border border-white/10 rounded px-2 py-0.5 font-mono-num text-white"
            />
          </div>
          <input
            type="text"
            value={diary.tomorrowWin}
            onChange={(e) => setDiary((d) => ({ ...d, tomorrowWin: e.target.value }))}
            placeholder="Tomorrow’s ONE non-negotiable win..."
            className="px-3 py-2 rounded-xl bg-[#090D14] border border-white/[0.07] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D6B26E]/50"
          />
        </div>
      </div>
    </div>
  );
}

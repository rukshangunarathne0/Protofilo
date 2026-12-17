import React from 'react';
import {
  Camera,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Droplets,
  Flame,
  AlertCircle,
  CheckSquare,
} from 'lucide-react';
import RadarSpiderChart from './RadarSpiderChart';
import { RUKSHAN_PROFILE } from '../data/rukshanProfile';
import { getT } from '../i18n/translations';

const DIARY_KEYS = ['wokeOnTime', 'officeByNine', 'workoutDone', 'rsdOrLearning'];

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
  lang = 'en',
}) {
  const t = getT(lang);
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

  const now = new Date();
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const nextRoutine =
    todayRoutines.find((r) => r.time >= nowHHMM && !completedIds.includes(r.id)) ||
    todayRoutines.find((r) => !completedIds.includes(r.id)) ||
    todayRoutines[0];

  const proteinTotal = (fuel.proteinLog || []).reduce((s, x) => s + (x.protein || 0), 0);
  const waterPct = Math.min(100, Math.round((fuel.waterMl / RUKSHAN_PROFILE.waterTargetMl) * 100));
  const proteinPct = Math.min(100, Math.round((proteinTotal / RUKSHAN_PROFILE.proteinTargetG) * 100));
  const diaryScore = DIARY_KEYS.filter((k) => diary[k]).length;
  const sugarHigh = fuel.sugarSpoons > RUKSHAN_PROFILE.sugarLimitSpoons;

  return (
    <div className="space-y-4">
      {/* Top Row: Score Summary + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold text-white tracking-tight">
                  {t.dashboard.greeting} · {RUKSHAN_PROFILE.name}
                </h1>
                <p className="text-xs text-[#8E8E98] mt-0.5 font-mono-num">
                  {RUKSHAN_PROFILE.weightKg}kg → {RUKSHAN_PROFILE.targetWeightKg}kg · {RUKSHAN_PROFILE.height}
                </p>
              </div>
              <button
                onClick={onOpenScanModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer transition"
              >
                <Camera className="w-3.5 h-3.5" />
                {t.dashboard.scanPhotoBtn}
              </button>
            </div>

            {/* Big calm numeric KPIs */}
            <div className="mt-6 grid grid-cols-2 gap-4 pb-5 border-b border-[#24242A]">
              <div>
                <div className="text-xs text-[#8E8E98]">{t.dashboard.currentScore}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-bold text-white font-mono-num tracking-tight">
                    {latestScan?.overall?.toFixed(1) ?? '—'}
                  </span>
                  {delta != null && (
                    <span
                      className={`text-xs font-mono-num font-semibold ${
                        delta >= 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'
                      }`}
                    >
                      {delta >= 0 ? `+${delta}` : delta} {t.dashboard.vsLastWk}
                    </span>
                  )}
                </div>
              </div>
              <div className="border-l border-[#24242A] pl-4">
                <div className="text-xs text-[#8E8E98]">{t.dashboard.potential}</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-4xl sm:text-5xl font-bold text-[#E4E4E7] font-mono-num tracking-tight">
                    {latestScan?.potential?.toFixed(1) ?? '8.7'}
                  </span>
                  <span className="text-sm text-[#71717A] font-mono-num">/10</span>
                </div>
              </div>
            </div>

            {/* Active Face-Scan Focus Priorities */}
            {routinePlanMeta?.topPriorities?.length > 0 && (
              <div className="mt-4">
                <div className="text-xs text-[#8E8E98] mb-2">{t.dashboard.focusNow}</div>
                <div className="flex flex-wrap gap-1.5">
                  {routinePlanMeta.topPriorities.map((p) => (
                    <button
                      key={p.key}
                      onClick={() => onNavigate('routine')}
                      className="px-2.5 py-1 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs text-[#E4E4E7] cursor-pointer transition flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E5A95E]" />
                      <span>{t.metrics[p.key]?.label || p.label}</span>
                      <span className="font-mono-num text-[#8E8E98]">{p.score.toFixed(1)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Next Reminder Row */}
            {nextRoutine && (
              <button
                onClick={() => onNavigate('routine')}
                className="mt-4 w-full rounded-xl bg-[#1A1A1F] hover:bg-[#202026] border border-[#26262E] px-3.5 py-3 flex items-center justify-between gap-3 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#141417] border border-[#2B2B33] font-mono-num text-xs text-[#E4E4E7] shrink-0">
                    <Clock className="w-3 h-3 text-[#8E8E98]" />
                    {nextRoutine.time}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#8E8E98]">{t.dashboard.nextUp}</div>
                    <div className="text-sm font-medium text-white truncate">{nextRoutine.title}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#71717A] shrink-0" />
              </button>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-[#24242A] flex items-center justify-between gap-2">
            <button
              onClick={() => onNavigate('workout')}
              className="text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {t.dashboard.logWorkoutBtn} →
            </button>
            <button
              onClick={() => onNavigate('routine')}
              className="text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {t.dashboard.viewAll} →
            </button>
          </div>
        </div>

        {/* Weekly Spider Preview */}
        <div className="lg:col-span-5 surface rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-white">{t.dashboard.weeklyComparison}</span>
            <button
              onClick={() => onNavigate('scan')}
              className="text-xs text-[#9898A3] hover:text-white cursor-pointer"
            >
              {t.dashboard.detailsLink} →
            </button>
          </div>
          {latestScan && (
            <RadarSpiderChart
              currentScores={latestScan.scores}
              previousScores={prevScan?.scores || null}
              potentialScores={latestScan.potentialScores}
              showPotential={false}
              compact
              lang={lang}
            />
          )}
        </div>
      </div>

      {/* Daily Metrics Row — Clean flat matte tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Water */}
        <div className="surface rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#8E8E98]">
              <span className="flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-[#60A5FA]" /> {t.dashboard.water}
              </span>
              <span className="font-mono-num">{waterPct}%</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono-num mt-2">
              {(fuel.waterMl / 1000).toFixed(2)}L
              <span className="text-xs font-normal text-[#71717A] ml-1">/ 3.0L</span>
            </div>
            <div className="h-1 rounded-full bg-[#24242A] mt-2.5 overflow-hidden">
              <div className="h-full bg-[#60A5FA] rounded-full" style={{ width: `${waterPct}%` }} />
            </div>
          </div>
          <button
            onClick={() => setFuel((f) => ({ ...f, waterMl: Math.min(6000, f.waterMl + 250) }))}
            className="mt-3.5 w-full py-1.5 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-[#E4E4E7] cursor-pointer transition"
          >
            {t.dashboard.addGlass}
          </button>
        </div>

        {/* Protein */}
        <div className="surface rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#8E8E98]">
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#34D399]" /> {t.dashboard.protein}
              </span>
              <span className="font-mono-num">{proteinPct}%</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono-num mt-2">
              {proteinTotal}g
              <span className="text-xs font-normal text-[#71717A] ml-1">/ 110g</span>
            </div>
            <div className="h-1 rounded-full bg-[#24242A] mt-2.5 overflow-hidden">
              <div className="h-full bg-[#34D399] rounded-full" style={{ width: `${proteinPct}%` }} />
            </div>
          </div>
          <button
            onClick={() => onNavigate('workout')}
            className="mt-3.5 w-full py-1.5 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-[#E4E4E7] cursor-pointer transition"
          >
            {t.dashboard.addFood}
          </button>
        </div>

        {/* Sugar */}
        <div className="surface rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#8E8E98]">
              <span className="flex items-center gap-1.5">
                <AlertCircle className={`w-3.5 h-3.5 ${sugarHigh ? 'text-[#F87171]' : 'text-[#E5A95E]'}`} />
                {t.dashboard.sugar}
              </span>
              <span className={`text-[11px] font-medium ${sugarHigh ? 'text-[#F87171]' : 'text-[#8E8E98]'}`}>
                {sugarHigh ? t.dashboard.sugarHigh : t.dashboard.sugarOk}
              </span>
            </div>
            <div className="text-2xl font-bold text-white font-mono-num mt-2">
              {fuel.sugarSpoons}
              <span className="text-xs font-normal text-[#71717A] ml-1">/ ≤4</span>
            </div>
            <div className="h-1 rounded-full bg-[#24242A] mt-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full ${sugarHigh ? 'bg-[#F87171]' : 'bg-[#E5A95E]'}`}
                style={{ width: `${Math.min(100, (fuel.sugarSpoons / 8) * 100)}%` }}
              />
            </div>
          </div>
          <button
            onClick={() => setFuel((f) => ({ ...f, sugarSpoons: f.sugarSpoons + 1 }))}
            className="mt-3.5 w-full py-1.5 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-[#E4E4E7] cursor-pointer transition"
          >
            {t.dashboard.addSpoon}
          </button>
        </div>

        {/* Today's Routine */}
        <div className="surface rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#8E8E98]">
              <span className="flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-[#E4E4E7]" />
                {t.days[todayShort]} {t.dashboard.routine}
              </span>
              <span className="font-mono-num">{routinePct}%</span>
            </div>
            <div className="text-2xl font-bold text-white font-mono-num mt-2">
              {doneToday}
              <span className="text-xs font-normal text-[#71717A] ml-1">/ {todayRoutines.length}</span>
            </div>
            <div className="h-1 rounded-full bg-[#24242A] mt-2.5 overflow-hidden">
              <div className="h-full bg-[#FAFAFA] rounded-full" style={{ width: `${routinePct}%` }} />
            </div>
          </div>
          <button
            onClick={() => onNavigate('routine')}
            className="mt-3.5 w-full py-1.5 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-[#E4E4E7] cursor-pointer transition"
          >
            {t.dashboard.openList}
          </button>
        </div>
      </div>

      {/* Night Check-in */}
      <div className="surface rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">{t.dashboard.diaryTitle}</h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">{t.dashboard.diarySub}</p>
          </div>
          <span className="font-mono-num text-sm font-semibold text-white px-2.5 py-1 rounded-lg bg-[#1C1C21] border border-[#2B2B33]">
            {diaryScore} / 4
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {DIARY_KEYS.map((key) => {
            const checked = !!diary[key];
            return (
              <button
                key={key}
                onClick={() => setDiary((d) => ({ ...d, [key]: !d[key] }))}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition cursor-pointer ${
                  checked
                    ? 'bg-[#1D1D22] border-[#3F3F46] text-white'
                    : 'bg-[#111114] border-[#222228] text-[#A1A1AA] hover:border-[#32323A]'
                }`}
              >
                {checked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[#52525B] shrink-0" />
                )}
                <span className="text-xs font-medium">{t.dashboard.diaryChecks[key]}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
          <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#111114] border border-[#222228] text-xs text-[#D4D4D8] cursor-pointer">
            <span>{t.dashboard.phoneAway}</span>
            <input
              type="checkbox"
              checked={!!diary.phoneAway}
              onChange={(e) => setDiary((d) => ({ ...d, phoneAway: e.target.checked }))}
              className="accent-[#34D399]"
            />
          </label>
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#111114] border border-[#222228] text-xs text-[#D4D4D8]">
            <span>{t.dashboard.sleepHrs}</span>
            <input
              type="number"
              step="0.5"
              min="2"
              max="12"
              value={diary.sleepHours}
              onChange={(e) => setDiary((d) => ({ ...d, sleepHours: e.target.value }))}
              className="w-16 text-right bg-[#1C1C21] border border-[#2B2B33] rounded-md px-2 py-1 font-mono-num text-white"
            />
          </div>
          <input
            type="text"
            value={diary.tomorrowWin}
            onChange={(e) => setDiary((d) => ({ ...d, tomorrowWin: e.target.value }))}
            placeholder={t.dashboard.tomorrowPlaceholder}
            className="px-3 py-2.5 rounded-xl bg-[#111114] border border-[#222228] text-xs text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#52525B]"
          />
        </div>
      </div>
    </div>
  );
}

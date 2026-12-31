import React, { useState } from 'react';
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
  Scissors,
  User,
  Award,
} from 'lucide-react';
import RadarSpiderChart from './RadarSpiderChart';
import { getFaceArchetype, getHairstyleGuide } from '../utils/faceAnalyzer';
import { getBodyRank } from '../utils/bodyAnalyzer';
import { getT } from '../i18n/translations';

const DIARY_KEYS = ['wokeOnTime', 'officeByNine', 'workoutDone', 'rsdOrLearning'];

export default function DashboardView({
  userProfile,
  onUpdateProfile,
  isRukshanDevice,
  scans,
  bodySnapshots,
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
  const si = lang === 'si';
  const [editingProfile, setEditingProfile] = useState(false);
  const [heroAngle, setHeroAngle] = useState('front');
  const [nameInput, setNameInput] = useState(userProfile.name || '');
  const [weightInput, setWeightInput] = useState(String(userProfile.weightKg || ''));
  const [heightInput, setHeightInput] = useState(userProfile.height || '');

  const latestScan = scans.length > 0 ? scans[scans.length - 1] : null;
  const prevScan = scans.length > 1 ? scans[scans.length - 2] : null;
  const delta =
    latestScan && prevScan ? +(latestScan.overall - prevScan.overall).toFixed(1) : null;

  const currentArchetype = latestScan ? getFaceArchetype(latestScan.overall, lang) : null;
  const potentialArchetype = latestScan ? getFaceArchetype(latestScan.potential, lang) : null;
  const hairGuide = latestScan ? getHairstyleGuide(latestScan.faceShape || 'diamond', lang) : null;

  const latestBody = bodySnapshots?.length ? bodySnapshots[bodySnapshots.length - 1] : null;
  const bodyRank = latestBody ? getBodyRank(latestBody.overall) : null;

  // User face portrait shown in main hero (never leak Rukshan's photo to other users)
  const facePhotoUrl =
    latestScan?.portraitDataUrl ||
    latestScan?.thumbnailDataUrl ||
    (isRukshanDevice ? '/assets/potential.jpg' : null);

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
  const waterTarget = userProfile.waterTargetMl || 3000;
  const proteinTarget = userProfile.proteinTargetG || 110;
  const sugarLimit = userProfile.sugarLimitSpoons || 4;
  const waterPct = Math.min(100, Math.round((fuel.waterMl / waterTarget) * 100));
  const proteinPct = Math.min(100, Math.round((proteinTotal / proteinTarget) * 100));
  const diaryScore = DIARY_KEYS.filter((k) => diary[k]).length;
  const sugarHigh = fuel.sugarSpoons > sugarLimit;

  const saveProfile = (e) => {
    e.preventDefault();
    onUpdateProfile({
      name: nameInput.trim() || (si ? 'ඔබ' : 'You'),
      weightKg: parseFloat(weightInput) || userProfile.weightKg || 65,
      height: heightInput.trim() || userProfile.height || `5'9"`,
    });
    setEditingProfile(false);
  };

  return (
    <div className="space-y-4">
      {/* Main Hero: User Face + Score + Archetype Tier + Potential + Hairstyle */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            {/* Profile header row */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-semibold text-white tracking-tight">
                    {t.dashboard.greeting} · {userProfile.name}
                  </h1>
                  <button
                    onClick={() => setEditingProfile((v) => !v)}
                    className="text-[11px] text-[#71717A] hover:text-white cursor-pointer"
                  >
                    {editingProfile ? (si ? 'වසන්න' : 'Close') : si ? 'සකසන්න' : 'Edit'}
                  </button>
                </div>
                <p className="text-xs text-[#8E8E98] mt-0.5 font-mono-num">
                  {userProfile.weightKg}kg · {userProfile.height}
                  {bodyRank && (
                    <span className="ml-2" style={{ color: bodyRank.color }}>
                      · Body {bodyRank.name} ({latestBody.overall.toFixed(1)})
                    </span>
                  )}
                </p>
              </div>
              <button
                onClick={onOpenScanModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer transition shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                {t.dashboard.scanPhotoBtn}
              </button>
            </div>

            {editingProfile && (
              <form
                onSubmit={saveProfile}
                className="mb-4 p-3 rounded-xl bg-[#111114] border border-[#26262E] grid grid-cols-3 gap-2"
              >
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder={si ? 'නම' : 'Name'}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
                />
                <input
                  type="number"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="kg"
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white font-mono-num"
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    placeholder={`5'9"`}
                    className="min-w-0 flex-1 px-2 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white font-mono-num"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              </form>
            )}

            {/* USER FACE + RATING + FACE TIER NAME + POTENTIAL */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pb-5 border-b border-[#24242A]">
              {/* User Face Portrait Box (supports Front + Side toggle) */}
              <div className="flex flex-col items-center gap-1.5 shrink-0 self-center sm:self-auto">
                <button
                  onClick={onOpenScanModal}
                  className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-[#1A1A1F] border border-[#2B2B33] group cursor-pointer"
                  title={si ? 'ඉදිරිපස + පැති ඡායාරූප ස්කෑන් කරන්න' : 'Scan Front + Side photos'}
                >
                  {facePhotoUrl ? (
                    <>
                      <img
                        src={
                          heroAngle === 'side' && latestScan?.sidePortraitDataUrl
                            ? latestScan.sidePortraitDataUrl
                            : facePhotoUrl
                        }
                        alt={userProfile.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1.5 inset-x-1.5 py-0.5 rounded-md bg-black/70 text-[10px] font-medium text-white text-center opacity-90 group-hover:opacity-100">
                        {si ? 'යාවත්කාලීන කරන්න' : 'Update photo'}
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center">
                      <User className="w-7 h-7 text-[#63636E] mb-1" />
                      <span className="text-[11px] font-medium text-[#D4D4D8]">
                        {si ? 'ඉදිරිපස + පැති' : 'Front + Side'}
                      </span>
                    </div>
                  )}
                </button>
                {latestScan?.sidePortraitDataUrl && (
                  <div className="inline-flex rounded-lg bg-[#1A1A1F] border border-[#2A2A32] p-0.5 text-[10px]">
                    <button
                      onClick={() => setHeroAngle('front')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        heroAngle === 'front' ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold' : 'text-[#8E8E98]'
                      }`}
                    >
                      {si ? 'ඉදිරිපස' : 'Front'}
                    </button>
                    <button
                      onClick={() => setHeroAngle('side')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        heroAngle === 'side' ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold' : 'text-[#8E8E98]'
                      }`}
                    >
                      {si ? 'පැත්ත' : 'Side'}
                    </button>
                  </div>
                )}
              </div>

              {/* Rating + Archetype Tier + Potential */}
              <div className="flex-1 min-w-0">
                {latestScan && currentArchetype ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#1E1E24] border border-[#32323B]"
                        style={{ color: currentArchetype.color }}
                      >
                        {currentArchetype.name}
                      </span>
                      <span className="text-xs text-[#8E8E98]">{currentArchetype.sub}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] text-[#8E8E98]">{t.dashboard.currentScore}</div>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-3xl sm:text-4xl font-bold text-white font-mono-num">
                            {latestScan.overall.toFixed(1)}
                          </span>
                          <span className="text-xs text-[#71717A] font-mono-num">/10</span>
                        </div>
                        {delta != null && (
                          <div
                            className={`text-[11px] font-mono-num font-medium mt-0.5 ${
                              delta >= 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'
                            }`}
                          >
                            {delta >= 0 ? `+${delta}` : delta} {t.dashboard.vsLastWk}
                          </div>
                        )}
                      </div>

                      <div className="border-l border-[#24242A] pl-3">
                        <div className="text-[11px] text-[#8E8E98]">{t.dashboard.potential}</div>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-3xl sm:text-4xl font-bold text-[#E4E4E7] font-mono-num">
                            {latestScan.potential.toFixed(1)}
                          </span>
                          <span className="text-xs text-[#71717A] font-mono-num">/10</span>
                        </div>
                        {potentialArchetype && (
                          <div className="text-[11px] text-[#E5A95E] font-medium mt-0.5">
                            → {potentialArchetype.name}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Face Shape + Top Hairstyle Quick Line */}
                    {hairGuide && (
                      <button
                        onClick={() => onNavigate('scan')}
                        className="mt-3 w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#1A1A1F] hover:bg-[#222229] border border-[#26262E] text-left cursor-pointer transition"
                      >
                        <span className="text-[11px] text-[#D4D4D8] truncate flex items-center gap-1.5">
                          <Scissors className="w-3.5 h-3.5 text-[#8E8E98] shrink-0" />
                          <strong className="text-white">{hairGuide.label}</strong>
                          <span className="text-[#8E8E98]">· {hairGuide.styles[0]?.name}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="py-2">
                    <div className="text-sm font-semibold text-white">
                      {si ? 'ඔබේ මුහුණ ලකුණු කර ගන්න' : 'Scan your face to get your rating'}
                    </div>
                    <p className="text-xs text-[#8E8E98] mt-1 leading-relaxed">
                      {si
                        ? 'ඔබේ මුහුණේ ලකුණු, Potential, මට්ටම (HTN / Chad / True Adam), මුහුණේ හැඩයට ගැලපෙන කොණ්ඩා විලාසිතා සහ දිනචර්යාව ලබා ගන්න.'
                        : 'Get your Face Rating, Potential, Tier (MTN → Chad → True Adam), Face Shape + Hairstyle match, and a custom daily routine.'}
                    </p>
                    <button
                      onClick={onOpenScanModal}
                      className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {si ? 'ඡායාරූපයක් ගන්න / තෝරන්න' : 'Take or choose face photo'}
                    </button>
                  </div>
                )}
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
              className="text-xs font-medium text-[#A1A1AA] hover:text-white cursor-pointer flex items-center gap-1"
            >
              <Award className="w-3.5 h-3.5" />
              {si ? 'ශරීර ලකුණු සහ ව්‍යායාම' : 'Body rank & workouts'} →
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
          {latestScan ? (
            <RadarSpiderChart
              currentScores={latestScan.scores}
              previousScores={prevScan?.scores || null}
              potentialScores={latestScan.potentialScores}
              showPotential={false}
              compact
              lang={lang}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs text-[#8E8E98] max-w-[220px] leading-relaxed">
                {si
                  ? 'මුහුණ ස්කෑන් කළ පසු ඔබේ සතිපතා ප්‍රගති සටහන මෙතැන පෙන්වයි.'
                  : 'Scan your face once to unlock your weekly comparison chart.'}
              </p>
              <button
                onClick={onOpenScanModal}
                className="mt-3 px-3.5 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-xs font-medium text-white cursor-pointer"
              >
                {t.dashboard.scanPhotoBtn}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Daily Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
              <span className="text-xs font-normal text-[#71717A] ml-1">/ {proteinTarget}g</span>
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
              <span className="text-xs font-normal text-[#71717A] ml-1">/ ≤{sugarLimit}</span>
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

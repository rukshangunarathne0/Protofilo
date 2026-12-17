import React, { useEffect, useState } from 'react';
import {
  Droplets,
  Flame,
  Plus,
  Copy,
  Check,
  Download,
  Upload,
  Trash2,
  AlertCircle,
  Award,
  Trophy,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  COACH_EXERCISE_TEMPLATE,
  SL_PROTEIN_PRESETS,
} from '../data/rukshanProfile';
import BodyRadarChart from './BodyRadarChart';
import BodySetupModal from './BodySetupModal';
import {
  BODY_PARTS,
  getBodyRank,
  evaluateWorkoutAndGrowth,
} from '../utils/bodyAnalyzer';
import { playSoftChime } from '../utils/notifications';
import { getT } from '../i18n/translations';

function parseTotalReps(setsStr) {
  const nums = String(setsStr || '')
    .split(/[^0-9]+/)
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0);
  return nums.reduce((a, b) => a + b, 0);
}

export default function WorkoutFuelView({
  userProfile,
  isRukshanDevice,
  fuel,
  setFuel,
  sessions,
  onSaveEvaluatedSession,
  onDeleteSession,
  bodySnapshots,
  customPlan,
  onApplyCustomPlan,
  plancheLadder,
  setPlancheLadder,
  onCopyDailyReport,
  onExportBackup,
  onImportBackup,
  lang = 'en',
}) {
  const t = getT(lang);
  const si = lang === 'si';

  const [copied, setCopied] = useState(false);
  const [customFood, setCustomFood] = useState({ name: '', protein: '' });
  const [showLogger, setShowLogger] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [activePlanDayIdx, setActivePlanDayIdx] = useState(0);
  const [celebration, setCelebration] = useState(null);

  const activeTemplate =
    customPlan?.templateExercises?.length > 0
      ? customPlan.templateExercises
      : isRukshanDevice
      ? COACH_EXERCISE_TEMPLATE
      : [
          { name: 'Push-ups', defaultWeight: 'BW', targetNote: '3–4× max clean reps' },
          { name: 'Pull-ups / Assisted Pull-ups', defaultWeight: 'BW', targetNote: '3–4× clean reps' },
          { name: 'Bench Press / Dips', defaultWeight: '25kg / BW', targetNote: '3×8–10' },
          { name: 'Lateral Dumbbell Raise', defaultWeight: '2×2.5kg', targetNote: '3×12 strict' },
          { name: 'Squats', defaultWeight: 'BW / 25kg', targetNote: '3×10–12' },
          { name: 'Plank / Leg Raises', defaultWeight: 'BW', targetNote: '3×12 / 60s' },
        ];

  const [draftTitle, setDraftTitle] = useState(`Session #${sessions.length + 1}`);
  const [draftSleep, setDraftSleep] = useState('7.0');
  const [draftWarmup, setDraftWarmup] = useState(true);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftRows, setDraftRows] = useState(() =>
    activeTemplate.map((ex) => ({
      name: ex.name,
      weight: ex.defaultWeight,
      sets: '',
      hint: ex.targetNote,
    }))
  );
  const [extraEx, setExtraEx] = useState({ name: '', weight: 'BW', sets: '' });

  // Sync draft template when user builds a new custom plan
  useEffect(() => {
    setDraftRows(
      activeTemplate.map((ex) => ({
        name: ex.name,
        weight: ex.defaultWeight,
        sets: '',
        hint: ex.targetNote,
      }))
    );
  }, [customPlan?.createdAt, isRukshanDevice]);

  const loadPlanDayIntoLogger = (dayObj) => {
    setDraftTitle(si ? dayObj.daySi : dayObj.day);
    setDraftRows(
      dayObj.exercises.map((ex) => ({
        name: ex.name,
        weight: ex.defaultWeight,
        sets: '',
        hint: ex.targetNote,
      }))
    );
    setShowLogger(true);
  };

  const latestBody = bodySnapshots?.length ? bodySnapshots[bodySnapshots.length - 1] : null;
  const prevBody = bodySnapshots?.length > 1 ? bodySnapshots[bodySnapshots.length - 2] : null;
  const overallBodyRank = latestBody ? getBodyRank(latestBody.overall) : null;
  const overallBodyDelta =
    latestBody && prevBody ? +(latestBody.overall - prevBody.overall).toFixed(1) : null;

  // Find weakest body part
  const weakestPartKey = latestBody
    ? BODY_PARTS.slice().sort(
        (a, b) => (latestBody.scores?.[a.key] ?? 4) - (latestBody.scores?.[b.key] ?? 4)
      )[0]?.key
    : null;

  const waterTarget = userProfile.waterTargetMl || 3000;
  const proteinTarget = userProfile.proteinTargetG || 110;
  const sugarLimit = userProfile.sugarLimitSpoons || 4;
  const waterPct = Math.min(100, Math.round((fuel.waterMl / waterTarget) * 100));
  const proteinTotal = (fuel.proteinLog || []).reduce((s, item) => s + (item.protein || 0), 0);
  const proteinPct = Math.min(100, Math.round((proteinTotal / proteinTarget) * 100));
  const sugarOver = fuel.sugarSpoons > sugarLimit;

  const adjustWater = (delta) =>
    setFuel((f) => ({ ...f, waterMl: Math.max(0, Math.min(6000, f.waterMl + delta)) }));

  const addProteinItem = (name, protein) => {
    const p = parseInt(protein, 10);
    if (!name.trim() || !p || p <= 0) return;
    setFuel((f) => ({
      ...f,
      proteinLog: [
        { id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: name.trim(), protein: p },
        ...(f.proteinLog || []),
      ],
    }));
  };

  const removeProteinItem = (id) =>
    setFuel((f) => ({ ...f, proteinLog: (f.proteinLog || []).filter((x) => x.id !== id) }));

  const adjustSugar = (delta) =>
    setFuel((f) => ({ ...f, sugarSpoons: Math.max(0, Math.min(25, f.sugarSpoons + delta)) }));

  const updateDraftRow = (idx, field, val) =>
    setDraftRows((rows) => rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));

  const handleAddExtraRow = () => {
    if (!extraEx.name.trim()) return;
    setDraftRows((rows) => [
      ...rows,
      { name: extraEx.name.trim(), weight: extraEx.weight || 'BW', sets: extraEx.sets || '', hint: '' },
    ]);
    setExtraEx({ name: '', weight: 'BW', sets: '' });
  };

  const handleSaveWorkout = (e) => {
    e.preventDefault();
    const completed = draftRows
      .filter((r) => r.sets.trim() !== '')
      .map((r) => ({
        name: r.name,
        weight: r.weight || 'BW',
        sets: r.sets.trim(),
        totalReps: parseTotalReps(r.sets),
      }));
    if (completed.length === 0) return;

    const today = new Date().toISOString().slice(0, 10);
    const rawSession = {
      id: `wo-${Date.now()}`,
      date: today,
      title: draftTitle.trim() || `Session (${today})`,
      sleepHours: parseFloat(draftSleep) || 7.0,
      wristWarmup: draftWarmup,
      notes: draftNotes.trim(),
      exercises: completed,
    };

    const evaluated = evaluateWorkoutAndGrowth(rawSession, sessions, latestBody?.scores);
    onSaveEvaluatedSession(evaluated);
    setCelebration({
      id: rawSession.id,
      title: rawSession.title,
      prs: evaluated.prs,
      growthByPart: evaluated.growthByPart,
      overallGain: evaluated.overallGain,
      rankUps: evaluated.rankUps,
    });
    if (evaluated.prs.length > 0 || evaluated.rankUps.length > 0) {
      playSoftChime();
    }

    setDraftTitle(`Session #${sessions.length + 2}`);
    setDraftNotes('');
    setDraftRows(
      activeTemplate.map((ex) => ({
        name: ex.name,
        weight: ex.defaultWeight,
        sets: '',
        hint: ex.targetNote,
      }))
    );
    setShowLogger(false);
  };

  const cyclePlancheStatus = (id) => {
    const order = ['locked', 'active', 'unlocked'];
    setPlancheLadder((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = order[(order.indexOf(item.status) + 1) % order.length];
        return { ...item, status: next };
      })
    );
  };

  const updatePlancheBest = (id, best) => {
    setPlancheLadder((prev) => prev.map((item) => (item.id === id ? { ...item, best } : item)));
  };

  const handleCopy = () => {
    onCopyDailyReport();
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleImportFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        onImportBackup(parsed);
      } catch {
        // handled by parent
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const benchmarks = isRukshanDevice
    ? ['Australian Pull-ups', 'Bench Press', 'Bicep Curls', 'Lateral Dumbbell Raise']
    : Array.from(
        new Set(sessions.flatMap((s) => s.exercises.map((e) => e.name)))
      ).slice(0, 4);

  return (
    <div className="space-y-4">
      {/* ANIMATED POST-WORKOUT GROWTH + PR CONGRATULATIONS NOTIFICATION */}
      {celebration && (
        <div className="animate-toast-in rounded-2xl bg-[#13221C] border border-[#2B5946] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Trophy className="w-4 h-4 text-[#34D399]" />
                <span className="text-sm font-semibold text-white">
                  {celebration.prs.length > 0
                    ? si
                      ? `සුභ පැතුම්! අලුත් වාර්තා ${celebration.prs.length} ක් බිඳ දැමුවා!`
                      : `Congrats! You beat ${celebration.prs.length} personal record${celebration.prs.length > 1 ? 's' : ''}!`
                    : si
                    ? 'ව්‍යායාමය සාර්ථකව අවසන් — ශරීර වර්ධනය යාවත්කාලීන කළා'
                    : 'Workout logged — body growth updated'}
                </span>
                {celebration.overallGain > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#34D399]/20 text-[#34D399] font-mono-num text-xs font-semibold">
                    {si ? 'මුළු ඇඟ' : 'Body'} +{celebration.overallGain.toFixed(1)}
                  </span>
                )}
              </div>

              {/* Per-muscle growth chips */}
              {Object.keys(celebration.growthByPart || {}).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[#A7F3D0] mr-1">
                    {si ? 'වර්ධනය වූ අංශ:' : 'Muscle growth:'}
                  </span>
                  {Object.entries(celebration.growthByPart).map(([partKey, gain]) => {
                    const bp = BODY_PARTS.find((b) => b.key === partKey);
                    return (
                      <span
                        key={partKey}
                        className="animate-pr-pop px-2.5 py-0.5 rounded-md bg-black/30 border border-[#34D399]/30 text-xs font-mono-num text-[#6EE7B7]"
                      >
                        {si ? bp?.labelSi : bp?.label} +{gain.toFixed(1)}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Rank ups */}
              {celebration.rankUps?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {celebration.rankUps.map((ru, i) => {
                    const bp = BODY_PARTS.find((b) => b.key === ru.part);
                    return (
                      <span
                        key={i}
                        className="animate-pr-pop inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A2215] border border-[#E5A95E]/40 text-xs font-semibold text-[#E5A95E]"
                      >
                        <Award className="w-3.5 h-3.5" />
                        {si ? bp?.labelSi : bp?.label}: {ru.fromRank} → {ru.toRank}!
                      </span>
                    );
                  })}
                </div>
              )}

              {/* PR list */}
              {celebration.prs.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {celebration.prs.map((pr, i) => (
                    <span
                      key={i}
                      className="animate-pr-pop inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] text-xs font-semibold"
                    >
                      <TrendingUp className="w-3.5 h-3.5 text-[#059669]" />
                      {pr.exercise}: {pr.diffLabel} ({pr.newVal})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setCelebration(null)}
              className="p-1 rounded-lg text-[#9898A3] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* BODY RATING + BODY SPIDER GRAPH (NOW VS LAST TIME) + PLAN BUILDER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-lg font-semibold text-white tracking-tight">
                {si ? 'ශරීර ලකුණු සහ Rank' : 'Body Rating & Rank'}
              </h1>
              <button
                onClick={() => setSetupOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {latestBody
                  ? si
                    ? 'නව ස්කෑන් / සැලසුම'
                    : 'Scan / Rebuild Plan'
                  : si
                  ? 'ශරීර ස්කෑන් සහ සැලසුම'
                  : 'Body Scan & Plan'}
              </button>
            </div>

            {latestBody && overallBodyRank ? (
              <div className="mt-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#24242A]">
                  <div>
                    <div className="text-xs text-[#8E8E98]">
                      {si ? 'සමස්ත ශරීර ලකුණු' : 'Overall body score'}
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl font-bold text-white font-mono-num">
                        {latestBody.overall.toFixed(1)}
                      </span>
                      <span className="text-xs text-[#71717A] font-mono-num">/10</span>
                      {overallBodyDelta != null && overallBodyDelta !== 0 && (
                        <span
                          className={`text-xs font-mono-num font-semibold ${
                            overallBodyDelta > 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'
                          }`}
                        >
                          {overallBodyDelta > 0 ? `+${overallBodyDelta}` : overallBodyDelta}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[#8E8E98]">{si ? 'මුළු Rank' : 'Overall rank'}</div>
                    <span
                      className="inline-block mt-1 px-3 py-1 rounded-lg text-sm font-bold"
                      style={{ color: overallBodyRank.color, backgroundColor: overallBodyRank.bg }}
                    >
                      {overallBodyRank.name}
                    </span>
                    {overallBodyRank.next && (
                      <div className="text-[11px] text-[#71717A] font-mono-num mt-1">
                        +{overallBodyRank.toNext} → {overallBodyRank.next.name}
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#8E8E98] mt-3.5 leading-relaxed">
                  {si
                    ? 'දුර්වල අංශ අඩුම Rank (Iron / Bronze) වලින් ආරම්භ වේ. ඔබ ව්‍යායාම කර බර හෝ වාර වැඩි කරන විට Rank එක ඉහළ යයි.'
                    : 'Weak body parts start at lower ranks (Iron / Bronze). Logging workouts and beating previous reps or weight grows your score and promotes each muscle’s rank.'}
                </p>

                {customPlan && (
                  <div className="mt-3.5 rounded-xl bg-[#1A1A1F] border border-[#26262E] p-3 text-xs">
                    <div className="font-semibold text-white">
                      {customPlan.styleLabel} · {customPlan.daysPerWeek}{' '}
                      {si ? 'දින/සතියට' : 'days/wk'}
                    </div>
                    <div className="text-[#8E8E98] mt-0.5">{customPlan.goalLabel}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-xl bg-[#111114] border border-[#222228] p-4">
                <div className="text-sm font-semibold text-white">
                  {si
                    ? 'ඔබට ගැලපෙන Gym / Calisthenics සැලසුම සාදා ගන්න'
                    : 'Get your custom Gym or Calisthenics plan'}
                </div>
                <p className="text-xs text-[#8E8E98] mt-1 leading-relaxed">
                  {si
                    ? 'ශරීර ඡායාරූපයක් ස්කෑන් කර ප්‍රශ්න 5කට පිළිතුරු දෙන්න — ඔබේ සමස්ත ශරීර Spider Graph එක, එක් එක් අංශයේ Rank එක සහ හොඳම ව්‍යායාම සැලසුම එසැණින් සෑදේ.'
                    : 'Scan a body photo (optional) and answer 5 fast questions to unlock your Body Spider Graph, per-muscle Ranks, and custom Gym/Calisthenics split.'}
                </p>
                <button
                  onClick={() => setSetupOpen(true)}
                  className="mt-3.5 w-full py-2.5 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                >
                  {si ? 'ආරම්භ කරන්න (තත්පර 20)' : 'Start Body Check & Build Plan'}
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#24242A] flex items-center justify-between text-[11px] text-[#71717A] font-mono-num">
            <span>Iron → Bronze → Silver → Gold → Plat → Diamond → Apex</span>
          </div>
        </div>

        {/* Body Spider Graph (Now vs Last Time) */}
        <div className="lg:col-span-7 surface rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {si ? 'සමස්ත ශරීර Spider Graph (දැන් සහ පෙර)' : 'Overall Body Chart (Now vs Last Time)'}
              </h2>
              <p className="text-xs text-[#8E8E98]">
                {si
                  ? 'සෑම ව්‍යායාමයකටම පසු ස්වයංක්‍රීයව යාවත්කාලීන වේ'
                  : 'Updates automatically after every logged workout'}
              </p>
            </div>
            {bodySnapshots?.length > 1 && (
              <span className="text-[11px] text-[#8E8E98] font-mono-num">
                {bodySnapshots.length} {si ? 'සටහන්' : 'logs'}
              </span>
            )}
          </div>

          {latestBody ? (
            <BodyRadarChart
              currentScores={latestBody.scores}
              previousScores={prevBody?.scores || null}
              lang={lang}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-xs text-[#8E8E98] max-w-xs">
                {si
                  ? 'ශරීර ස්කෑන් / ප්‍රශ්නාවලිය අවසන් කළ පසු ඔබේ Body Spider Graph එක මෙහි පෙන්වයි.'
                  : 'Complete the 20-second body check to generate your 6-part body radar chart.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* INDIVIDUAL BODY PART RATINGS + RANK SYSTEM */}
      {latestBody && (
        <div className="surface rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {si ? 'එක් එක් ශරීර අංශයේ ලකුණු සහ Rank' : 'Body Part Ratings & Ranks'}
              </h2>
              <p className="text-xs text-[#8E8E98]">
                {si
                  ? 'දුර්වල අංශයට ප්‍රමුඛතාව දී පුහුණු වී Rank එක උස්සන්න'
                  : 'Weakest muscles carry lower ranks — train them consistently to rank up'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {BODY_PARTS.map((bp) => {
              const score = Number(latestBody.scores?.[bp.key]) || 4.0;
              const prevScore = prevBody?.scores?.[bp.key];
              const diff = prevScore != null ? +(score - prevScore).toFixed(1) : null;
              const rank = getBodyRank(score);
              const isWeakest = bp.key === weakestPartKey;

              return (
                <div
                  key={bp.key}
                  className="rounded-xl bg-[#111114] border border-[#222228] p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-white">
                          {si ? bp.labelSi : bp.label}
                        </span>
                        {isWeakest && (
                          <span className="px-1.5 py-0.5 rounded bg-[#2A1618] text-[#FCA5A5] text-[10px] font-medium">
                            {si ? 'දුර්වලම' : 'Weakest'}
                          </span>
                        )}
                      </div>
                      <span
                        className="inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-semibold"
                        style={{ color: rank.color, backgroundColor: rank.bg }}
                      >
                        {rank.name}
                      </span>
                    </div>

                    <div className="text-right font-mono-num">
                      <div className="text-xl font-bold text-white">{score.toFixed(1)}</div>
                      {diff != null && diff !== 0 && (
                        <div className={`text-[11px] font-semibold ${diff > 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'}`}>
                          {diff > 0 ? `+${diff}` : diff}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="h-1.5 rounded-full bg-[#24242A] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${rank.progressPct}%`, backgroundColor: rank.color }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-[#71717A] font-mono-num mt-1.5">
                      <span>{rank.name}</span>
                      <span>
                        {rank.next
                          ? `+${rank.toNext} → ${rank.next.name}`
                          : si
                          ? 'උපරිම Rank'
                          : 'Max Rank'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CUSTOM GYM / CALISTHENICS WEEKLY PLAN VIEWER */}
      {customPlan?.days?.length > 0 && (
        <div className="surface rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {si ? 'ඔබේ ව්‍යායාම සැලසුම' : 'Your Custom Workout Plan'} · {customPlan.styleLabel}
              </h2>
              <p className="text-xs text-[#8E8E98]">{customPlan.goalLabel}</p>
            </div>
            <button
              onClick={() => loadPlanDayIntoLogger(customPlan.days[activePlanDayIdx])}
              className="px-3 py-1.5 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
            >
              {si ? 'මෙම දිනය සටහන් කරන්න' : 'Log this day'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
            {customPlan.days.map((d, idx) => (
              <button
                key={d.day}
                onClick={() => setActivePlanDayIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 cursor-pointer transition ${
                  activePlanDayIdx === idx
                    ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold'
                    : 'bg-[#1B1B20] text-[#9898A3] hover:text-white'
                }`}
              >
                {si ? `දින ${idx + 1}` : `Day ${idx + 1}`}
              </button>
            ))}
          </div>

          {customPlan.days[activePlanDayIdx] && (
            <div className="rounded-xl bg-[#111114] border border-[#222228] overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#222228] text-xs font-semibold text-white">
                {si
                  ? customPlan.days[activePlanDayIdx].daySi
                  : customPlan.days[activePlanDayIdx].day}
              </div>
              <div className="divide-y divide-[#1E1E24]">
                {customPlan.days[activePlanDayIdx].exercises.map((ex, i) => (
                  <div key={i} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-medium text-[#E4E4E7]">{ex.name}</div>
                      <div className="text-[11px] text-[#71717A]">{ex.targetNote}</div>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#9898A3] shrink-0">
                      {ex.defaultWeight}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* WORKOUT LOGGER */}
      <div className="surface rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              {t.workout.sessionsTitle} ({sessions.length})
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              {si
                ? 'වාර හෝ බර වැඩි කරන සෑම විටම PR සුභ පැතුම් සහ ශරීර වර්ධනය ගණනය වේ.'
                : 'Beat previous reps or weight on any exercise to earn a PR badge and grow your body rank.'}
            </p>
          </div>
          <button
            onClick={() => setShowLogger((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] font-semibold text-xs transition cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            {showLogger ? t.workout.closeLogger : t.workout.logBtn}
          </button>
        </div>

        {showLogger && (
          <form onSubmit={handleSaveWorkout} className="mt-4 pt-4 border-t border-[#24242A] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#8E8E98] mb-1">
                  {t.workout.sessionTitleLabel}
                </label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#8E8E98] mb-1">{t.workout.sleepLabel}</label>
                <input
                  type="number"
                  step="0.5"
                  min="2"
                  max="12"
                  value={draftSleep}
                  onChange={(e) => setDraftSleep(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white font-mono-num"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-[#D4D4D8] w-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftWarmup}
                    onChange={(e) => setDraftWarmup(e.target.checked)}
                    className="accent-[#34D399]"
                  />
                  <span>{t.workout.wristWarmupLabel}</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              {draftRows.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-[#111114] border border-[#222228] p-2.5"
                >
                  <div className="sm:col-span-5">
                    <div className="text-xs font-medium text-white">{row.name}</div>
                    {row.hint && <div className="text-[11px] text-[#71717A]">{row.hint}</div>}
                  </div>
                  <input
                    type="text"
                    value={row.weight}
                    onChange={(e) => updateDraftRow(idx, 'weight', e.target.value)}
                    placeholder={t.workout.weightPlaceholder}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-[#D4D4D8] font-mono-num"
                  />
                  <input
                    type="text"
                    value={row.sets}
                    onChange={(e) => updateDraftRow(idx, 'sets', e.target.value)}
                    placeholder={t.workout.setsPlaceholder}
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#32323A] text-xs text-white font-mono-num placeholder:text-[#52525B]"
                  />
                  <div className="sm:col-span-1 text-right font-mono-num text-xs text-[#34D399]">
                    {row.sets ? `${parseTotalReps(row.sets)}` : '—'}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#111114] border border-dashed border-[#2E2E36] p-3">
              <div className="text-xs font-medium text-[#D4D4D8] mb-2">{t.workout.extraHeading}</div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder={t.workout.extraNamePlaceholder}
                  value={extraEx.name}
                  onChange={(e) => setExtraEx((p) => ({ ...p, name: e.target.value }))}
                  className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white"
                />
                <input
                  type="text"
                  placeholder={t.workout.extraWeightPlaceholder}
                  value={extraEx.weight}
                  onChange={(e) => setExtraEx((p) => ({ ...p, weight: e.target.value }))}
                  className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white"
                />
                <input
                  type="text"
                  placeholder={t.workout.extraSetsPlaceholder}
                  value={extraEx.sets}
                  onChange={(e) => setExtraEx((p) => ({ ...p, sets: e.target.value }))}
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleAddExtraRow}
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] text-xs font-medium text-white cursor-pointer"
                >
                  + {t.workout.addRow}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder={t.workout.notesPlaceholder}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] font-semibold text-xs cursor-pointer"
              >
                {t.workout.saveWorkout}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* PAST SESSIONS — WITH INLINE PR CONGRATULATIONS & MUSCLE GROWTH BADGES */}
      {sessions.length > 0 && (
        <div className="surface rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">{t.workout.historyTitle}</h3>
          <div className="space-y-3">
            {[...sessions].reverse().map((s) => (
              <div key={s.id} className="rounded-xl bg-[#111114] border border-[#222228] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-white">{s.title}</span>
                    <span className="text-xs text-[#71717A] font-mono-num">{s.date}</span>
                    <span className="text-xs text-[#8E8E98] font-mono-num">
                      · {t.workout.sleepShort} {s.sleepHours}h
                    </span>
                    {s.overallGain > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#142921] text-[#34D399] text-[10px] font-mono-num font-semibold">
                        Body +{s.overallGain.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => onDeleteSession(s.id)}
                    className="p-1 rounded text-[#71717A] hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Growth per muscle on this session */}
                {s.growthByPart && Object.keys(s.growthByPart).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {Object.entries(s.growthByPart).map(([pk, g]) => {
                      const bp = BODY_PARTS.find((b) => b.key === pk);
                      return (
                        <span
                          key={pk}
                          className="px-2 py-0.5 rounded bg-[#18181D] border border-[#26262E] text-[10px] font-mono-num text-[#34D399]"
                        >
                          {si ? bp?.labelSi : bp?.label} +{g.toFixed(1)}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {s.exercises.map((ex, i) => (
                    <div
                      key={i}
                      className={`rounded-lg px-2.5 py-2 text-[11px] flex flex-col gap-1 ${
                        ex.pr
                          ? 'bg-[#14241E] border border-[#2B5946]'
                          : 'bg-[#18181D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#E4E4E7] font-medium truncate">{ex.name}</span>
                        <span className="font-mono-num text-[#34D399] shrink-0">
                          {ex.weight !== 'BW' ? `${ex.weight} · ` : ''}
                          {ex.sets}
                        </span>
                      </div>
                      {ex.pr && (
                        <div className="animate-pr-pop inline-flex items-center gap-1 text-[10px] font-semibold text-[#6EE7B7]">
                          <Trophy className="w-3 h-3 shrink-0" />
                          <span>
                            {si ? 'සුභ පැතුම්! PR' : 'Congrats! PR'} ({ex.pr.diffLabel})
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {s.notes && <p className="text-[11px] text-[#8E8E98] mt-2">“{s.notes}”</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Strength Trends + Planche Milestones */}
      {(benchmarks.length > 0 || isRukshanDevice || customPlan?.style !== 'gym') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {benchmarks.length > 0 && (
            <div className="lg:col-span-7 surface rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-white mb-3.5">{t.workout.trendsTitle}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {benchmarks.map((exName) => {
                  const history = sessions
                    .map((s) => {
                      const found = s.exercises.find((e) => e.name === exName);
                      return found
                        ? { date: s.date.slice(5), weight: found.weight, reps: found.totalReps }
                        : null;
                    })
                    .filter(Boolean);
                  if (history.length === 0) return null;
                  const maxReps = Math.max(1, ...history.map((h) => h.reps));
                  const latest = history[history.length - 1];
                  return (
                    <div key={exName} className="rounded-xl bg-[#111114] border border-[#222228] p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-white truncate pr-2">{exName}</span>
                        {latest && (
                          <span className="text-[11px] font-mono-num text-[#9898A3] shrink-0">
                            {latest.weight}
                          </span>
                        )}
                      </div>
                      <div className="mt-3 flex items-end gap-2 h-16">
                        {history.map((h, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                            <span className="text-[9px] font-mono-num text-[#8E8E98] mb-0.5">
                              {h.reps}
                            </span>
                            <div
                              className={`w-full rounded-t ${
                                i === history.length - 1 ? 'bg-[#34D399]' : 'bg-[#2A2A32]'
                              }`}
                              style={{ height: `${Math.max(16, (h.reps / maxReps) * 100)}%` }}
                            />
                            <span className="text-[9px] font-mono-num text-[#63636E] mt-1">{h.date}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div
            className={`${
              benchmarks.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
            } surface rounded-2xl p-5`}
          >
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="text-sm font-semibold text-white">{t.workout.plancheTitle}</h3>
              <span className="text-[11px] text-[#71717A]">{t.workout.plancheHint}</span>
            </div>
            <div className="divide-y divide-[#222228]">
              {plancheLadder.map((step) => (
                <div key={step.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">{step.name}</div>
                    <div className="text-[11px] text-[#71717A]">{step.eta}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="text"
                      value={step.best}
                      onChange={(e) => updatePlancheBest(step.id, e.target.value)}
                      className="w-16 px-1.5 py-0.5 rounded bg-[#0B0B0D] border border-[#26262E] text-[10px] font-mono-num text-[#D4D4D8] text-center"
                    />
                    <button
                      onClick={() => cyclePlancheStatus(step.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                        step.status === 'unlocked'
                          ? 'bg-[#34D399]/15 text-[#34D399]'
                          : step.status === 'active'
                          ? 'bg-[#E5A95E]/15 text-[#E5A95E]'
                          : 'bg-[#1D1D22] text-[#71717A]'
                      }`}
                    >
                      {t.workout.statusLabels[step.status]}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fuel Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9898A3] flex items-center gap-1.5 font-medium">
                <Droplets className="w-3.5 h-3.5 text-[#60A5FA]" /> {t.workout.waterTitle}
              </span>
              <span className="font-mono-num text-[#60A5FA]">{waterPct}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-bold text-white">{(fuel.waterMl / 1000).toFixed(2)}L</span>
              <span className="text-xs text-[#71717A]">{t.workout.waterTarget}</span>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-[#24242A] overflow-hidden">
              <div className="h-full rounded-full bg-[#60A5FA]" style={{ width: `${waterPct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <button
              onClick={() => adjustWater(250)}
              className="py-2 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-white cursor-pointer"
            >
              +250ml
            </button>
            <button
              onClick={() => adjustWater(500)}
              className="py-2 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
            >
              +500ml
            </button>
            <button
              onClick={() => adjustWater(-250)}
              className="py-2 rounded-lg bg-[#111114] hover:bg-[#1C1C21] border border-[#24242A] text-xs text-[#9898A3] cursor-pointer"
            >
              -250ml
            </button>
          </div>
        </div>

        <div className="surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9898A3] flex items-center gap-1.5 font-medium">
                <Flame className="w-3.5 h-3.5 text-[#34D399]" /> {t.workout.proteinTitle}
              </span>
              <span className="font-mono-num text-[#34D399]">{proteinPct}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-bold text-white">{proteinTotal}g</span>
              <span className="text-xs text-[#71717A]">{t.workout.proteinTarget}</span>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-[#24242A] overflow-hidden">
              <div className="h-full rounded-full bg-[#34D399]" style={{ width: `${proteinPct}%` }} />
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addProteinItem(customFood.name, customFood.protein);
              setCustomFood({ name: '', protein: '' });
            }}
            className="flex gap-1.5 mt-4"
          >
            <input
              type="text"
              placeholder={t.workout.customFoodPlaceholder}
              value={customFood.name}
              onChange={(e) => setCustomFood((p) => ({ ...p, name: e.target.value }))}
              className="min-w-0 flex-1 px-2.5 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white placeholder:text-[#52525B]"
            />
            <input
              type="number"
              min="1"
              max="150"
              placeholder="g"
              value={customFood.protein}
              onChange={(e) => setCustomFood((p) => ({ ...p, protein: e.target.value }))}
              className="w-14 px-2 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white font-mono-num"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] font-semibold text-xs cursor-pointer"
            >
              {t.workout.add}
            </button>
          </form>
        </div>

        <div
          className={`rounded-2xl p-5 flex flex-col justify-between border ${
            sugarOver ? 'bg-[#221315] border-[#4E2328]' : 'surface'
          }`}
        >
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9898A3] flex items-center gap-1.5 font-medium">
                <AlertCircle className={`w-3.5 h-3.5 ${sugarOver ? 'text-[#F87171]' : 'text-[#E5A95E]'}`} />
                {t.workout.sugarTitle}
              </span>
              <span className={`text-[11px] font-medium ${sugarOver ? 'text-[#F87171]' : 'text-[#34D399]'}`}>
                {sugarOver ? t.workout.sugarRisk : t.workout.sugarSafe}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-bold text-white">{fuel.sugarSpoons}</span>
              <span className="text-xs text-[#71717A]">{t.workout.sugarTarget}</span>
            </div>
            <p className="text-[11px] text-[#8E8E98] mt-1.5 leading-relaxed">{t.workout.sugarHint}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <button
              onClick={() => adjustSugar(1)}
              className="py-2 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-white cursor-pointer"
            >
              +1
            </button>
            <button
              onClick={() => adjustSugar(2)}
              className="py-2 rounded-lg bg-[#1C1C21] hover:bg-[#25252C] border border-[#2B2B33] text-xs font-medium text-[#E5A95E] cursor-pointer"
            >
              +2
            </button>
            <button
              onClick={() => adjustSugar(-1)}
              className="py-2 rounded-lg bg-[#111114] hover:bg-[#1C1C21] border border-[#24242A] text-xs text-[#9898A3] cursor-pointer"
            >
              -1
            </button>
          </div>
        </div>
      </div>

      {/* Quick-add foods */}
      <div className="surface rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">{t.workout.quickAddTitle}</h2>
          <span className="text-xs text-[#71717A]">{t.workout.quickAddHint}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SL_PROTEIN_PRESETS.map((p) => {
            const label = t.foods[p.name] || p.name;
            return (
              <button
                key={p.name}
                onClick={() => addProteinItem(label, p.protein)}
                className="px-3 py-1.5 rounded-lg bg-[#1B1B20] hover:bg-[#25252C] border border-[#292931] text-xs text-[#E4E4E7] transition cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3 h-3 text-[#34D399]" />
                <span>{label}</span>
                <span className="font-mono-num text-[#9898A3]">+{p.protein}g</span>
              </button>
            );
          })}
        </div>

        {(fuel.proteinLog || []).length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#24242A] flex flex-wrap gap-2">
            {fuel.proteinLog.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111114] border border-[#26262E] text-xs text-[#E4E4E7]"
              >
                {item.name} <strong className="font-mono-num text-[#34D399]">{item.protein}g</strong>
                <button
                  onClick={() => removeProteinItem(item.id)}
                  className="text-[#71717A] hover:text-[#F87171] cursor-pointer ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Report & Backup */}
      <div className="surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-white">{t.workout.syncTitle}</div>
          <p className="text-xs text-[#8E8E98] mt-0.5">{t.workout.syncSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAFAFA] text-[#0B0B0D] font-semibold text-xs cursor-pointer hover:bg-[#E4E4E7]"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t.workout.copied : t.workout.copyReport}
          </button>
          <button
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2B2B33] text-xs font-medium text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t.workout.backup}
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2B2B33] text-xs font-medium text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {t.workout.restore}
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>

      {/* Body Scan & Custom Plan Builder Modal */}
      <BodySetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onComplete={(out) => {
          onApplyCustomPlan(out);
          setSetupOpen(false);
        }}
        lang={lang}
      />
    </div>
  );
}

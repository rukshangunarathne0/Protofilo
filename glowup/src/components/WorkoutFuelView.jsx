import React, { useState } from 'react';
import {
  Dumbbell,
  Droplets,
  Flame,
  Plus,
  Copy,
  Check,
  Download,
  Upload,
  Trophy,
  Trash2,
  AlertTriangle,
  Moon,
  Sparkles,
} from 'lucide-react';
import {
  COACH_EXERCISE_TEMPLATE,
  RUKSHAN_PROFILE,
  SL_PROTEIN_PRESETS,
} from '../data/rukshanProfile';

function parseTotalReps(setsStr) {
  const nums = String(setsStr || '')
    .split(/[^0-9]+/)
    .map((n) => parseInt(n, 10))
    .filter((n) => !Number.isNaN(n) && n > 0);
  return nums.reduce((a, b) => a + b, 0);
}

export default function WorkoutFuelView({
  fuel,
  setFuel,
  sessions,
  onAddSession,
  onDeleteSession,
  plancheLadder,
  setPlancheLadder,
  onCopyDailyReport,
  onExportBackup,
  onImportBackup,
}) {
  const [copied, setCopied] = useState(false);
  const [customFood, setCustomFood] = useState({ name: '', protein: '' });
  const [showLogger, setShowLogger] = useState(false);

  // Workout logger draft pre-loaded with Rukshan's exact coach routine
  const [draftTitle, setDraftTitle] = useState(`Coach Session #${sessions.length + 1}`);
  const [draftSleep, setDraftSleep] = useState('7.0');
  const [draftWarmup, setDraftWarmup] = useState(true);
  const [draftNotes, setDraftNotes] = useState('');
  const [draftRows, setDraftRows] = useState(() =>
    COACH_EXERCISE_TEMPLATE.map((ex) => ({
      name: ex.name,
      weight: ex.defaultWeight,
      sets: '',
      hint: ex.targetNote,
    }))
  );
  const [extraEx, setExtraEx] = useState({ name: '', weight: 'BW', sets: '' });

  const waterPct = Math.min(100, Math.round((fuel.waterMl / RUKSHAN_PROFILE.waterTargetMl) * 100));
  const proteinTotal = (fuel.proteinLog || []).reduce((s, item) => s + (item.protein || 0), 0);
  const proteinPct = Math.min(100, Math.round((proteinTotal / RUKSHAN_PROFILE.proteinTargetG) * 100));
  const sugarOver = fuel.sugarSpoons > RUKSHAN_PROFILE.sugarLimitSpoons;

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
      { name: extraEx.name.trim(), weight: extraEx.weight || 'BW', sets: extraEx.sets || '', hint: 'Added extra exercise' },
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
    onAddSession({
      id: `wo-${Date.now()}`,
      date: today,
      title: draftTitle.trim() || `Coach Session (${today})`,
      sleepHours: parseFloat(draftSleep) || 7.0,
      wristWarmup: draftWarmup,
      notes: draftNotes.trim(),
      exercises: completed,
    });
    setDraftTitle(`Coach Session #${sessions.length + 2}`);
    setDraftNotes('');
    setDraftRows(
      COACH_EXERCISE_TEMPLATE.map((ex) => ({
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

  // Pick 4 key benchmark exercises to show progression across logged sessions
  const benchmarks = ['Australian Pull-ups', 'Bench Press', 'Bicep Curls', 'Lateral Dumbbell Raise'];

  return (
    <div className="space-y-5">
      {/* FUEL TARGETS: Water (3.0L) • Protein (110g) • Sugar Guard (<=4 spoons) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Water Target */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Droplets className="w-4 h-4" /> Water &amp; Jaw Debloat
              </span>
              <span className="text-xs font-mono-num font-bold text-sky-300">{waterPct}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-extrabold text-white">
                {(fuel.waterMl / 1000).toFixed(2)}L
              </span>
              <span className="text-xs text-slate-400">
                / {(RUKSHAN_PROFILE.waterTargetMl / 1000).toFixed(1)}L target
              </span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-[#2EE6A6] transition-all duration-400"
                style={{ width: `${waterPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <button
              onClick={() => adjustWater(250)}
              className="py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-xs font-bold text-sky-200 cursor-pointer"
            >
              +250ml
            </button>
            <button
              onClick={() => adjustWater(500)}
              className="py-2 rounded-xl bg-sky-400 text-[#07090D] hover:bg-sky-300 text-xs font-bold cursor-pointer"
            >
              +500ml
            </button>
            <button
              onClick={() => adjustWater(-250)}
              className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              -250ml
            </button>
          </div>
        </div>

        {/* Protein Target */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2EE6A6] flex items-center gap-1.5">
                <Flame className="w-4 h-4" /> Lean Protein (60→64kg)
              </span>
              <span className="text-xs font-mono-num font-bold text-[#2EE6A6]">{proteinPct}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-extrabold text-white">{proteinTotal}g</span>
              <span className="text-xs text-slate-400">/ {RUKSHAN_PROFILE.proteinTargetG}g daily</span>
            </div>
            <div className="mt-2.5 h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D6B26E] to-[#2EE6A6] transition-all duration-400"
                style={{ width: `${proteinPct}%` }}
              />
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
              placeholder="Custom food..."
              value={customFood.name}
              onChange={(e) => setCustomFood((p) => ({ ...p, name: e.target.value }))}
              className="min-w-0 flex-1 px-2.5 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
            <input
              type="number"
              min="1"
              max="150"
              placeholder="g"
              value={customFood.protein}
              onChange={(e) => setCustomFood((p) => ({ ...p, protein: e.target.value }))}
              className="w-14 px-2 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white font-mono-num"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[#2EE6A6] text-[#07090D] font-bold text-xs cursor-pointer"
            >
              Add
            </button>
          </form>
        </div>

        {/* Sugar Guard (Nestomalt / Tea) */}
        <div
          className={`rounded-2xl p-4 sm:p-5 flex flex-col justify-between ${
            sugarOver
              ? 'bg-rose-950/35 border border-rose-500/40'
              : 'glass-card'
          }`}
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D6B26E] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Sugar Guard (Nestomalt)
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  sugarOver
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {sugarOver ? 'Face Bloat Risk' : 'Jaw-Safe'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 font-mono-num">
              <span className="text-3xl font-extrabold text-white">{fuel.sugarSpoons}</span>
              <span className="text-xs text-slate-400">
                / ≤{RUKSHAN_PROFILE.sugarLimitSpoons} spoons today
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              Cutting 9–12 spoons → ≤3 clears morning puffiness, T-zone oil &amp; dental plate staining.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4">
            <button
              onClick={() => adjustSugar(1)}
              className="py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-bold text-amber-200 cursor-pointer"
            >
              +1 Spoon
            </button>
            <button
              onClick={() => adjustSugar(2)}
              className="py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-bold text-rose-200 cursor-pointer"
            >
              +2 (Cup)
            </button>
            <button
              onClick={() => adjustSugar(-1)}
              className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              -1
            </button>
          </div>
        </div>
      </div>

      {/* 1-Tap Sri Lanka Protein Quick-Adds + Today's Food Log */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-white">1-Tap Sri Lanka Protein Quick-Add</h3>
          <span className="text-[11px] text-slate-400">Tap whenever you eat</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SL_PROTEIN_PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => addProteinItem(p.name, p.protein)}
              className="px-3 py-1.5 rounded-xl bg-[#090D14] hover:bg-white/10 border border-white/10 text-xs text-slate-200 transition cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-3 h-3 text-[#2EE6A6]" />
              <span>{p.name}</span>
              <span className="font-mono-num text-[#2EE6A6] font-bold">+{p.protein}g</span>
            </button>
          ))}
        </div>

        {(fuel.proteinLog || []).length > 0 && (
          <div className="mt-4 pt-3 border-t border-white/[0.06] flex flex-wrap gap-2">
            {fuel.proteinLog.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2EE6A6]/10 border border-[#2EE6A6]/25 text-xs text-emerald-100"
              >
                {item.name} <strong className="font-mono-num">{item.protein}g</strong>
                <button
                  onClick={() => removeProteinItem(item.id)}
                  className="text-emerald-300/60 hover:text-rose-300 cursor-pointer ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* WORKOUT SECTION: Coach 5-Day Program Logger + History */}
      <div className="glass-card-gold rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-semibold flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5" /> Coach 5-Day Calisthenics &amp; Strength Log
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              Pre-Loaded With Your Real Routine ({sessions.length} Sessions)
            </h2>
            <p className="text-xs text-slate-300/80 mt-0.5">
              Log sets, track cable assistance numbers, add extra exercises anytime, and watch your strength climb.
            </p>
          </div>
          <button
            onClick={() => setShowLogger((v) => !v)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] font-bold text-sm transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showLogger ? 'Close Logger' : 'Log Today’s Workout'}
          </button>
        </div>

        {/* Interactive Workout Session Form */}
        {showLogger && (
          <form onSubmit={handleSaveWorkout} className="mt-4 pt-4 border-t border-white/10 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">Session Title</label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1 flex items-center gap-1">
                  <Moon className="w-3 h-3" /> Sleep Last Night (hrs)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="2"
                  max="12"
                  value={draftSleep}
                  onChange={(e) => setDraftSleep(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white font-mono-num"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-slate-200 w-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftWarmup}
                    onChange={(e) => setDraftWarmup(e.target.checked)}
                    className="accent-[#2EE6A6]"
                  />
                  <span>3–5 min Wrist Warm-Up Done</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              {draftRows.map((row, idx) => (
                <div
                  key={`${row.name}-${idx}`}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-[#090D14] border border-white/[0.07] p-2.5"
                >
                  <div className="sm:col-span-5">
                    <div className="text-xs font-bold text-white">{row.name}</div>
                    <div className="text-[10px] text-slate-500">{row.hint}</div>
                  </div>
                  <input
                    type="text"
                    value={row.weight}
                    onChange={(e) => updateDraftRow(idx, 'weight', e.target.value)}
                    placeholder="Weight / Assist #"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-slate-200 font-mono-num"
                  />
                  <input
                    type="text"
                    value={row.sets}
                    onChange={(e) => updateDraftRow(idx, 'sets', e.target.value)}
                    placeholder="Sets e.g. 8, 8, 7"
                    className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-black/50 border border-[#2EE6A6]/30 text-xs text-white font-mono-num placeholder:text-slate-600"
                  />
                  <div className="sm:col-span-1 text-right font-mono-num text-xs text-[#2EE6A6] font-bold">
                    {row.sets ? `${parseTotalReps(row.sets)}r` : '—'}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Extra Exercise Row */}
            <div className="rounded-xl bg-white/[0.03] border border-dashed border-white/15 p-3">
              <div className="text-[11px] font-bold text-[#D6B26E] mb-2">
                + Did More Today? Add Extra Exercise
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Exercise name (e.g. Hanging Leg Raises, Frog Stand)"
                  value={extraEx.name}
                  onChange={(e) => setExtraEx((p) => ({ ...p, name: e.target.value }))}
                  className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Weight / sec"
                  value={extraEx.weight}
                  onChange={(e) => setExtraEx((p) => ({ ...p, weight: e.target.value }))}
                  className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Sets e.g. 12, 10, 10"
                  value={extraEx.sets}
                  onChange={(e) => setExtraEx((p) => ({ ...p, sets: e.target.value }))}
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleAddExtraRow}
                  className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                >
                  + Add Row
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder="Notes (e.g. clean form on 2.5kg laterals, top-half pull-up felt closer)"
                className="flex-1 px-3 py-2 rounded-lg bg-[#090D14] border border-white/10 text-xs text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2EE6A6] hover:bg-emerald-300 text-[#07090D] font-bold text-xs cursor-pointer"
              >
                Save Workout Session
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Benchmark Strength Progression + Planche Skill Ladder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-bold text-white mb-3">Strength Progression Trends</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {benchmarks.map((exName) => {
              const history = sessions
                .map((s) => {
                  const found = s.exercises.find((e) => e.name === exName);
                  return found ? { date: s.date.slice(5), weight: found.weight, reps: found.totalReps } : null;
                })
                .filter(Boolean);
              const maxReps = Math.max(1, ...history.map((h) => h.reps));
              const latest = history[history.length - 1];
              return (
                <div key={exName} className="rounded-xl bg-[#090D14] border border-white/[0.07] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{exName}</span>
                    {latest && (
                      <span className="text-[11px] font-mono-num text-[#D6B26E] font-semibold">
                        {latest.weight}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-end gap-2 h-16">
                    {history.map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                        <span className="text-[9px] font-mono-num text-slate-400 mb-0.5">{h.reps}</span>
                        <div
                          className={`w-full rounded-t-md ${
                            i === history.length - 1
                              ? 'bg-gradient-to-t from-[#2EE6A6]/60 to-[#2EE6A6]'
                              : 'bg-slate-600/40'
                          }`}
                          style={{ height: `${Math.max(16, (h.reps / maxReps) * 100)}%` }}
                        />
                        <span className="text-[9px] font-mono-num text-slate-500 mt-1">{h.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Planche Progression Ladder */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#D6B26E]" /> Dream Goal: Planche Ladder
            </h3>
            <span className="text-[10px] text-slate-400">Tap badge to update</span>
          </div>
          <div className="space-y-2">
            {plancheLadder.map((step) => (
              <div
                key={step.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#090D14] border border-white/[0.06] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{step.name}</div>
                  <div className="text-[10px] text-slate-500">{step.eta}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="text"
                    value={step.best}
                    onChange={(e) => updatePlancheBest(step.id, e.target.value)}
                    className="w-16 px-1.5 py-0.5 rounded bg-black/50 border border-white/10 text-[10px] font-mono-num text-slate-200 text-center"
                  />
                  <button
                    onClick={() => cyclePlancheStatus(step.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase cursor-pointer ${
                      step.status === 'unlocked'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : step.status === 'active'
                        ? 'bg-[#D6B26E]/20 text-[#F2D9A2]'
                        : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {step.status}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Workout Sessions List */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <h3 className="text-sm font-bold text-white mb-3">Logged Workout History</h3>
        <div className="space-y-3">
          {[...sessions].reverse().map((s) => (
            <div key={s.id} className="rounded-xl bg-[#090D14] border border-white/[0.07] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div>
                  <span className="text-sm font-bold text-white">{s.title}</span>
                  <span className="text-xs text-slate-400 font-mono-num ml-2">{s.date}</span>
                  <span className="text-[11px] text-sky-300 font-mono-num ml-2">
                    • Sleep {s.sleepHours}h
                  </span>
                </div>
                {sessions.length > 1 && (
                  <button
                    onClick={() => onDeleteSession(s.id)}
                    className="p-1 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {s.exercises.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="text-slate-200 font-medium truncate pr-2">{ex.name}</span>
                    <span className="font-mono-num text-[#2EE6A6] shrink-0">
                      {ex.weight !== 'BW' ? `${ex.weight} · ` : ''}
                      {ex.sets}
                    </span>
                  </div>
                ))}
              </div>
              {s.notes && <p className="text-[11px] text-slate-400 mt-2 italic">“{s.notes}”</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Daily Chat Sync + Backup Box */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-[#D6B26E] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Daily Check-In Sync (Send To Coach / AI)
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Copy today’s exact numbers in 1 tap to paste into our daily chat, or back up/restore all your scans &amp; logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2EE6A6] text-[#07090D] font-bold text-xs cursor-pointer hover:bg-emerald-300"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Today’s Report!' : 'Copy Daily Report'}
          </button>
          <button
            onClick={onExportBackup}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Restore
            <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>
      </div>
    </div>
  );
}

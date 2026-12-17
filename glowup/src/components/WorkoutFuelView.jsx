import React, { useState } from 'react';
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
} from 'lucide-react';
import {
  COACH_EXERCISE_TEMPLATE,
  RUKSHAN_PROFILE,
  SL_PROTEIN_PRESETS,
} from '../data/rukshanProfile';
import { getT } from '../i18n/translations';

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
  lang = 'en',
}) {
  const t = getT(lang);
  const [copied, setCopied] = useState(false);
  const [customFood, setCustomFood] = useState({ name: '', protein: '' });
  const [showLogger, setShowLogger] = useState(false);

  const [draftTitle, setDraftTitle] = useState(`Session #${sessions.length + 1}`);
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
    onAddSession({
      id: `wo-${Date.now()}`,
      date: today,
      title: draftTitle.trim() || `Session (${today})`,
      sleepHours: parseFloat(draftSleep) || 7.0,
      wristWarmup: draftWarmup,
      notes: draftNotes.trim(),
      exercises: completed,
    });
    setDraftTitle(`Session #${sessions.length + 2}`);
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

  const benchmarks = ['Australian Pull-ups', 'Bench Press', 'Bicep Curls', 'Lateral Dumbbell Raise'];

  return (
    <div className="space-y-4">
      {/* Fuel Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Water */}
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

        {/* Protein */}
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

        {/* Sugar */}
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

      {/* Quick-add SL foods */}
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

      {/* Workout Logger */}
      <div className="surface rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              {t.workout.sessionsTitle} ({sessions.length})
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">{t.workout.sessionsSub}</p>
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

      {/* Trends + Planche */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 surface rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3.5">{t.workout.trendsTitle}</h3>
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
                <div key={exName} className="rounded-xl bg-[#111114] border border-[#222228] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white">{exName}</span>
                    {latest && (
                      <span className="text-[11px] font-mono-num text-[#9898A3]">{latest.weight}</span>
                    )}
                  </div>
                  <div className="mt-3 flex items-end gap-2 h-16">
                    {history.map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                        <span className="text-[9px] font-mono-num text-[#8E8E98] mb-0.5">{h.reps}</span>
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

        <div className="lg:col-span-5 surface rounded-2xl p-5">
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

      {/* Past Sessions */}
      <div className="surface rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">{t.workout.historyTitle}</h3>
        <div className="space-y-3">
          {[...sessions].reverse().map((s) => (
            <div key={s.id} className="rounded-xl bg-[#111114] border border-[#222228] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div>
                  <span className="text-xs font-semibold text-white">{s.title}</span>
                  <span className="text-xs text-[#71717A] font-mono-num ml-2">{s.date}</span>
                  <span className="text-xs text-[#8E8E98] font-mono-num ml-2">
                    · {t.workout.sleepShort} {s.sleepHours}h
                  </span>
                </div>
                {sessions.length > 1 && (
                  <button
                    onClick={() => onDeleteSession(s.id)}
                    className="p-1 rounded text-[#71717A] hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {s.exercises.map((ex, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg bg-[#18181D] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="text-[#D4D4D8] truncate pr-2">{ex.name}</span>
                    <span className="font-mono-num text-[#34D399] shrink-0">
                      {ex.weight !== 'BW' ? `${ex.weight} · ` : ''}
                      {ex.sets}
                    </span>
                  </div>
                ))}
              </div>
              {s.notes && <p className="text-[11px] text-[#8E8E98] mt-2">“{s.notes}”</p>}
            </div>
          ))}
        </div>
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
    </div>
  );
}

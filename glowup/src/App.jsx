import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  ScanFace,
  BellRing,
  BookMarked,
  Dumbbell,
  X,
  Sparkles,
} from 'lucide-react';
import DashboardView from './components/DashboardView';
import FaceScanView from './components/FaceScanView';
import RoutineAlertsView from './components/RoutineAlertsView';
import GlowUpGuidesView from './components/GlowUpGuidesView';
import WorkoutFuelView from './components/WorkoutFuelView';
import ScanPhotoModal from './components/ScanPhotoModal';
import {
  DEFAULT_ROUTINES,
  INITIAL_SCANS,
  INITIAL_WORKOUT_SESSIONS,
  PLANCHE_LADDER,
  RUKSHAN_PROFILE,
} from './data/rukshanProfile';
import { fireRoutineNotification } from './utils/notifications';
import { generateRoutineForScan } from './utils/routineGenerator';

const STORAGE_KEY = 'apex_rukshan_os_v1';

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const DEFAULT_DAILY = {
  completedRoutineIds: [],
  fuel: {
    waterMl: 500,
    sugarSpoons: 0,
    proteinLog: [{ id: 'init-bf', name: 'Bread-Egg-Cheese Toast (1 egg)', protein: 11 }],
  },
  diary: {
    wokeOnTime: false,
    officeByNine: false,
    workoutDone: false,
    rsdOrLearning: false,
    phoneAway: false,
    sleepHours: '7.0',
    tomorrowWin: '',
  },
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Today', icon: LayoutDashboard },
  { id: 'scan', label: 'Face Scan', icon: ScanFace },
  { id: 'routine', label: 'Routine', icon: BellRing },
  { id: 'guides', label: 'Glow Lab', icon: BookMarked },
  { id: 'workout', label: 'Workout', icon: Dumbbell },
];

export default function App() {
  const saved = useRef(loadState()).current;
  const dateStr = todayKey();

  const [tab, setTab] = useState('dashboard');
  const [scans, setScans] = useState(() => saved?.scans || INITIAL_SCANS);

  const initialRoutineBundle = useRef(null);
  if (!initialRoutineBundle.current) {
    const latestInitial = (saved?.scans || INITIAL_SCANS).slice(-1)[0];
    if (saved && saved.routinePlanMeta !== undefined && Array.isArray(saved.routines)) {
      initialRoutineBundle.current = {
        routines: saved.routines,
        planMeta: saved.routinePlanMeta,
      };
    } else if (latestInitial) {
      // First load OR automatic upgrade from pre-adaptive v1 storage (keeps custom-* tasks)
      initialRoutineBundle.current = generateRoutineForScan(latestInitial, saved?.routines || []);
    } else {
      initialRoutineBundle.current = { routines: DEFAULT_ROUTINES, planMeta: null };
    }
  }

  const [routinePlanMeta, setRoutinePlanMeta] = useState(
    () => initialRoutineBundle.current.planMeta
  );
  const [routines, setRoutines] = useState(() => initialRoutineBundle.current.routines);
  const [sessions, setSessions] = useState(() => saved?.sessions || INITIAL_WORKOUT_SESSIONS);
  const [plancheLadder, setPlancheLadder] = useState(() => saved?.plancheLadder || PLANCHE_LADDER);
  const [dailyMap, setDailyMap] = useState(() => saved?.dailyMap || { [dateStr]: DEFAULT_DAILY });
  const [banner, setBanner] = useState(null);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [pendingScanRequest, setPendingScanRequest] = useState(null);

  const handleModalSelectFile = (file, label) => {
    setScanModalOpen(false);
    setPendingScanRequest({ id: Date.now(), file, label });
    setTab('scan');
  };

  const handleModalLiveCamera = (label) => {
    setScanModalOpen(false);
    setPendingScanRequest({ id: Date.now(), mode: 'liveCamera', label });
    setTab('scan');
  };

  const applyRoutineForScan = (scan, silent = false) => {
    const generated = generateRoutineForScan(scan, routines);
    setRoutines(generated.routines);
    setRoutinePlanMeta(generated.planMeta);
    if (!silent) {
      const focusNames = generated.planMeta.topPriorities
        .slice(0, 2)
        .map((p) => `${p.label} (${p.score.toFixed(1)})`)
        .join(' & ');
      setBanner(
        `✨ Routine rebuilt for this face! Top priority fixes: ${focusNames}. Open the Routine tab to check off today’s plan or export phone alarms.`
      );
    }
    return generated;
  };

  const resetDefaultRoutine = () => {
    const customOnly = routines.filter((r) => r.id?.startsWith('custom-'));
    setRoutines([...DEFAULT_ROUTINES, ...customOnly]);
    setRoutinePlanMeta(null);
    setBanner('Restored standard baseline 7-day routine (your custom tasks were kept).');
  };

  const firedAlertsRef = useRef(new Set());

  const todayData = dailyMap[dateStr] || DEFAULT_DAILY;

  const updateToday = (updater) => {
    setDailyMap((prev) => {
      const cur = prev[dateStr] || DEFAULT_DAILY;
      const next = typeof updater === 'function' ? updater(cur) : { ...cur, ...updater };
      return { ...prev, [dateStr]: next };
    });
  };

  const setFuel = (updater) =>
    updateToday((cur) => ({
      ...cur,
      fuel: typeof updater === 'function' ? updater(cur.fuel) : updater,
    }));

  const setDiary = (updater) =>
    updateToday((cur) => ({
      ...cur,
      diary: typeof updater === 'function' ? updater(cur.diary) : updater,
    }));

  const toggleRoutineComplete = (id) => {
    updateToday((cur) => {
      const exists = cur.completedRoutineIds.includes(id);
      return {
        ...cur,
        completedRoutineIds: exists
          ? cur.completedRoutineIds.filter((x) => x !== id)
          : [...cur.completedRoutineIds, id],
      };
    });
  };

  // Persist everything safely to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap })
      );
    } catch {
      // Handle quota edge-case if many high-res scans accumulate
    }
  }, [scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap]);

  // Live minute-accurate notification scheduler while app is open
  useEffect(() => {
    const checkAlerts = () => {
      const now = new Date();
      const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()];
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const stamp = `${todayKey()}-${hhmm}`;

      routines.forEach((r) => {
        if (!r.notifyEnabled) return;
        if (!r.days.includes(dayShort)) return;
        if (r.time !== hhmm) return;
        const alertKey = `${stamp}-${r.id}`;
        if (firedAlertsRef.current.has(alertKey)) return;
        firedAlertsRef.current.add(alertKey);
        fireRoutineNotification(r.title, r.detail);
        setBanner(`⏰ ${r.time} — ${r.title}: ${r.detail}`);
      });
    };

    checkAlerts();
    const timer = setInterval(checkAlerts, 20000);
    return () => clearInterval(timer);
  }, [routines]);

  const showToast = (msg) => {
    setBanner(msg);
  };

  const handleCopyDailyReport = () => {
    const latest = scans[scans.length - 1];
    const latestWo = sessions[sessions.length - 1];
    const proteinTotal = (todayData.fuel.proteinLog || []).reduce((s, x) => s + (x.protein || 0), 0);
    const diaryScore = ['wokeOnTime', 'officeByNine', 'workoutDone', 'rsdOrLearning'].filter(
      (k) => todayData.diary[k]
    ).length;

    const text = [
      `APEX Daily Report — ${dateStr} (${RUKSHAN_PROFILE.name})`,
      `• Face Score: ${latest?.overall?.toFixed(1) ?? '—'}/10 (Eyes ${latest?.scores?.eyes}, Jaw ${latest?.scores?.jawline}, Hair ${latest?.scores?.hair}, Skin ${latest?.scores?.cheeks})`,
      `• Water: ${(todayData.fuel.waterMl / 1000).toFixed(2)}L / 3.0L`,
      `• Protein: ${proteinTotal}g / ${RUKSHAN_PROFILE.proteinTargetG}g`,
      `• Sugar Spoons: ${todayData.fuel.sugarSpoons} (target ≤${RUKSHAN_PROFILE.sugarLimitSpoons})`,
      `• Sleep: ${todayData.diary.sleepHours}h | Phone away from bed: ${todayData.diary.phoneAway ? 'YES' : 'NO'}`,
      `• Diary Score: ${diaryScore}/4 | Routine steps done: ${todayData.completedRoutineIds.length}`,
      latestWo
        ? `• Latest Workout (${latestWo.date}): ${latestWo.exercises
            .map((e) => `${e.name} ${e.weight !== 'BW' ? e.weight + ' ' : ''}[${e.sets}]`)
            .join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast('Copied today’s full APEX check-in report — paste it straight into our daily chat!');
  };

  const handleExportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `APEX_Rukshan_Backup_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup JSON exported safely.');
  };

  const handleImportBackup = (data) => {
    if (!data || typeof data !== 'object') {
      showToast('Invalid backup file.');
      return;
    }
    if (Array.isArray(data.scans)) setScans(data.scans);
    if (Array.isArray(data.routines)) setRoutines(data.routines);
    if (data.routinePlanMeta !== undefined) setRoutinePlanMeta(data.routinePlanMeta);
    if (Array.isArray(data.sessions)) setSessions(data.sessions);
    if (Array.isArray(data.plancheLadder)) setPlancheLadder(data.plancheLadder);
    if (data.dailyMap && typeof data.dailyMap === 'object') setDailyMap(data.dailyMap);
    showToast('Backup restored! All scans, workouts & routines updated.');
  };

  return (
    <div className="min-h-screen bg-[#07090D] text-[#F2F4F8] flex flex-col lg:flex-row">
      {/* Subtle luxury radial atmosphere */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(214,178,110,0.08),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(46,230,166,0.06),transparent_45%)]" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/[0.07] bg-[#090C12]/95 sticky top-0 h-screen p-5 z-20">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D6B26E] to-[#8C6A2E] flex items-center justify-center text-[#07090D] font-black text-base shadow-[0_0_20px_rgba(214,178,110,0.3)]">
            A
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-[0.14em] text-white">APEX OS</div>
            <div className="text-[10px] text-[#D6B26E] font-medium">Biometric &amp; Calisthenics</div>
          </div>
        </div>

        <nav className="mt-7 space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#D6B26E]/15 text-[#F6DFB0] border border-[#D6B26E]/35'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#D6B26E]' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5">
          <div className="text-[10px] uppercase tracking-wider text-[#2EE6A6] font-bold flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Built For {RUKSHAN_PROFILE.name}
          </div>
          <div className="text-xs text-slate-300 mt-1 font-medium">
            100% Free • Private On-Device Face AI
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">{RUKSHAN_PROFILE.location}</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 pb-24 lg:pb-8">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#07090D]/90 backdrop-blur-md border-b border-white/[0.07] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#D6B26E] to-[#8C6A2E] flex items-center justify-center text-[#07090D] font-black text-xs">
              A
            </div>
            <div>
              <div className="text-xs font-extrabold tracking-[0.14em] text-white">APEX OS</div>
              <div className="text-[10px] text-[#D6B26E]">{RUKSHAN_PROFILE.name} • Free Local AI</div>
            </div>
          </div>
          <button
            onClick={() => setScanModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-[#D6B26E] text-[#090C11] text-[11px] font-bold cursor-pointer"
          >
            Scan Face
          </button>
        </header>

        {/* Live Toast / Notification Banner */}
        {banner && (
          <div className="mx-4 lg:mx-8 mt-4 rounded-xl bg-[#131C28] border border-[#2EE6A6]/45 px-4 py-3 flex items-start justify-between gap-3 shadow-lg">
            <span className="text-xs text-emerald-100 leading-relaxed">{banner}</span>
            <button
              onClick={() => setBanner(null)}
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="w-full max-w-6xl mx-auto px-4 lg:px-8 py-5">
          {tab === 'dashboard' && (
            <DashboardView
              scans={scans}
              routines={routines}
              routinePlanMeta={routinePlanMeta}
              completedIds={todayData.completedRoutineIds}
              fuel={todayData.fuel}
              setFuel={setFuel}
              diary={todayData.diary}
              setDiary={setDiary}
              onOpenScanModal={() => setScanModalOpen(true)}
              onNavigate={setTab}
            />
          )}

          {tab === 'scan' && (
            <FaceScanView
              scans={scans}
              routinePlanMeta={routinePlanMeta}
              pendingScanRequest={pendingScanRequest}
              onConsumePendingScan={() => setPendingScanRequest(null)}
              onOpenScanModal={() => setScanModalOpen(true)}
              onAddScan={(s) => {
                setScans((prev) => [...prev, s]);
                applyRoutineForScan(s);
              }}
              onApplyRoutineForScan={(s) => applyRoutineForScan(s)}
              onGoToRoutine={() => setTab('routine')}
              onDeleteScan={(id) => setScans((prev) => prev.filter((s) => s.id !== id))}
            />
          )}

          {tab === 'routine' && (
            <RoutineAlertsView
              routines={routines}
              setRoutines={setRoutines}
              routinePlanMeta={routinePlanMeta}
              onResetDefaultRoutine={resetDefaultRoutine}
              onOpenScanModal={() => setScanModalOpen(true)}
              completedIds={todayData.completedRoutineIds}
              onToggleComplete={toggleRoutineComplete}
              onTriggerBanner={showToast}
            />
          )}

          {tab === 'guides' && <GlowUpGuidesView />}

          {tab === 'workout' && (
            <WorkoutFuelView
              fuel={todayData.fuel}
              setFuel={setFuel}
              sessions={sessions}
              onAddSession={(s) => {
                setSessions((prev) => [...prev, s]);
                setDiary((d) => ({ ...d, workoutDone: true, sleepHours: String(s.sleepHours) }));
                showToast(`Saved "${s.title}"! Diary workout box checked automatically.`);
              }}
              onDeleteSession={(id) => setSessions((prev) => prev.filter((s) => s.id !== id))}
              plancheLadder={plancheLadder}
              setPlancheLadder={setPlancheLadder}
              onCopyDailyReport={handleCopyDailyReport}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>
      </div>

      {/* Global Take Photo / Choose Photo Modal */}
      <ScanPhotoModal
        open={scanModalOpen}
        onClose={() => setScanModalOpen(false)}
        onSelectFile={handleModalSelectFile}
        onStartLiveCamera={handleModalLiveCamera}
      />

      {/* Mobile Bottom Tab Bar (Redmi 14C friendly) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#090C12]/95 backdrop-blur-lg border-t border-white/[0.08] px-2 py-2 flex items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition cursor-pointer ${
                active ? 'text-[#D6B26E]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

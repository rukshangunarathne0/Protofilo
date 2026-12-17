import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  Camera,
  CalendarCheck2,
  BookOpen,
  Dumbbell,
  X,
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
import { generateRoutineForScan, relocalizeRoutinesForLanguage } from './utils/routineGenerator';
import { getT } from './i18n/translations';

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
  { id: 'dashboard', icon: Home },
  { id: 'scan', icon: Camera },
  { id: 'routine', icon: CalendarCheck2 },
  { id: 'guides', icon: BookOpen },
  { id: 'workout', icon: Dumbbell },
];

function LanguageSwitch({ lang, onToggle }) {
  return (
    <button
      onClick={onToggle}
      title={lang === 'en' ? 'Switch to Sinhala (සිංහල)' : 'Switch to English'}
      className="inline-flex items-center rounded-lg bg-[#1A1A1F] border border-[#2A2A32] p-0.5 text-[11px] font-medium cursor-pointer shrink-0"
      aria-label="Change language between English and Sinhala"
    >
      <span
        className={`px-2 py-0.5 rounded-md transition ${
          lang === 'en' ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold' : 'text-[#8E8E98]'
        }`}
      >
        EN
      </span>
      <span
        className={`px-2 py-0.5 rounded-md transition ${
          lang === 'si' ? 'bg-[#FAFAFA] text-[#0B0B0D] font-semibold' : 'text-[#8E8E98]'
        }`}
      >
        සිං
      </span>
    </button>
  );
}

export default function App() {
  const saved = useRef(loadState()).current;
  const dateStr = todayKey();

  const [tab, setTab] = useState('dashboard');
  const [lang, setLang] = useState(() => (saved?.lang === 'si' ? 'si' : 'en'));
  const [scans, setScans] = useState(() => saved?.scans || INITIAL_SCANS);

  const initialRoutineBundle = useRef(null);
  if (!initialRoutineBundle.current) {
    const latestInitial = (saved?.scans || INITIAL_SCANS).slice(-1)[0];
    const startLang = saved?.lang === 'si' ? 'si' : 'en';
    if (saved && saved.routinePlanMeta !== undefined && Array.isArray(saved.routines)) {
      initialRoutineBundle.current = {
        routines: saved.routines,
        planMeta: saved.routinePlanMeta,
      };
    } else if (latestInitial) {
      initialRoutineBundle.current = generateRoutineForScan(
        latestInitial,
        saved?.routines || [],
        startLang
      );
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

  const firedAlertsRef = useRef(new Set());
  const t = getT(lang);

  useEffect(() => {
    document.documentElement.lang = lang === 'si' ? 'si' : 'en';
  }, [lang]);

  const toggleLanguage = () => {
    const nextLang = lang === 'en' ? 'si' : 'en';
    setLang(nextLang);
    if (routinePlanMeta?.scanId) {
      const sourceScan =
        scans.find((s) => s.id === routinePlanMeta.scanId) || scans[scans.length - 1];
      if (sourceScan) {
        const updated = relocalizeRoutinesForLanguage(routines, sourceScan, nextLang);
        setRoutines(updated.routines);
        setRoutinePlanMeta(updated.planMeta);
      }
    }
  };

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
    const generated = generateRoutineForScan(scan, routines, lang);
    setRoutines(generated.routines);
    setRoutinePlanMeta(generated.planMeta);
    if (!silent) {
      const focusNames = generated.planMeta.topPriorities
        .slice(0, 2)
        .map((p) => `${p.label} (${p.score.toFixed(1)})`)
        .join(' & ');
      setBanner(
        lang === 'si'
          ? `මෙම මුහුණට ගැලපෙන දිනචර්යාව සැකසුවා — ප්‍රධාන අවධානය: ${focusNames}.`
          : `Routine updated for this face — top priorities: ${focusNames}.`
      );
    }
    return generated;
  };

  const resetDefaultRoutine = () => {
    const customOnly = routines.filter((r) => r.id?.startsWith('custom-'));
    setRoutines([...DEFAULT_ROUTINES, ...customOnly]);
    setRoutinePlanMeta(null);
    setBanner(
      lang === 'si'
        ? 'සාමාන්‍ය දිනචර්යාව නැවත සැකසුවා.'
        : 'Restored standard baseline routine.'
    );
  };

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

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lang, scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap })
      );
    } catch {
      // ignore quota edge-case
    }
  }, [lang, scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap]);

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
        setBanner(`${r.time} — ${r.title}`);
      });
    };

    checkAlerts();
    const timer = setInterval(checkAlerts, 20000);
    return () => clearInterval(timer);
  }, [routines]);

  const showToast = (msg) => setBanner(msg);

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
    showToast(
      lang === 'si' ? 'අද දෛනික වාර්තාව copy කළා.' : 'Copied today’s daily report.'
    );
  };

  const handleExportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ lang, scans, routines, routinePlanMeta, sessions, plancheLadder, dailyMap }, null, 2)],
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
    showToast(lang === 'si' ? 'Backup ගොනුව බාගත විය.' : 'Backup file saved.');
  };

  const handleImportBackup = (data) => {
    if (!data || typeof data !== 'object') {
      showToast('Invalid backup file.');
      return;
    }
    if (data.lang === 'en' || data.lang === 'si') setLang(data.lang);
    if (Array.isArray(data.scans)) setScans(data.scans);
    if (Array.isArray(data.routines)) setRoutines(data.routines);
    if (data.routinePlanMeta !== undefined) setRoutinePlanMeta(data.routinePlanMeta);
    if (Array.isArray(data.sessions)) setSessions(data.sessions);
    if (Array.isArray(data.plancheLadder)) setPlancheLadder(data.plancheLadder);
    if (data.dailyMap && typeof data.dailyMap === 'object') setDailyMap(data.dailyMap);
    showToast(lang === 'si' ? 'Backup දත්ත නැවත පූරණය විය.' : 'Backup restored.');
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex flex-col lg:flex-row">
      {/* Desktop Sidebar — Clean matte, zero AI glow */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-[#222228] bg-[#0F0F12] sticky top-0 h-screen p-4 z-20">
        <div className="flex items-center justify-between px-2 py-1">
          <div>
            <div className="text-sm font-bold tracking-tight text-white">APEX</div>
            <div className="text-[11px] text-[#71717A]">{t.brandSub}</div>
          </div>
          <LanguageSwitch lang={lang} onToggle={toggleLanguage} />
        </div>

        <nav className="mt-6 space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#1D1D22] text-white'
                    : 'text-[#8E8E98] hover:text-white hover:bg-[#16161B]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#71717A]'}`} />
                <span>{t.nav[item.id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-[#222228] px-2">
          <button
            onClick={() => setScanModalOpen(true)}
            className="w-full py-2.5 px-3 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Camera className="w-3.5 h-3.5" />
            {t.dashboard.scanPhotoBtn}
          </button>
          <div className="text-[11px] text-[#63636E] mt-3">
            {RUKSHAN_PROFILE.name} · {RUKSHAN_PROFILE.location}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
        {/* Mobile Top Bar with compact EN | සිං switch */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#0B0B0D]/95 backdrop-blur-sm border-b border-[#222228] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-bold tracking-tight text-white">APEX</span>
            <span className="text-xs text-[#63636E] truncate">{RUKSHAN_PROFILE.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitch lang={lang} onToggle={toggleLanguage} />
            <button
              onClick={() => setScanModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {t.headerScanBtn}
            </button>
          </div>
        </header>

        {/* Clean Toast Banner */}
        {banner && (
          <div className="mx-4 lg:mx-8 mt-4 rounded-xl bg-[#18181D] border border-[#2C2C35] px-4 py-3 flex items-start justify-between gap-3">
            <span className="text-xs text-[#E4E4E7] leading-relaxed">{banner}</span>
            <button
              onClick={() => setBanner(null)}
              className="text-[#8E8E98] hover:text-white cursor-pointer shrink-0"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5">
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
              lang={lang}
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
              lang={lang}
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
              lang={lang}
            />
          )}

          {tab === 'guides' && <GlowUpGuidesView lang={lang} />}

          {tab === 'workout' && (
            <WorkoutFuelView
              fuel={todayData.fuel}
              setFuel={setFuel}
              sessions={sessions}
              onAddSession={(s) => {
                setSessions((prev) => [...prev, s]);
                setDiary((d) => ({ ...d, workoutDone: true, sleepHours: String(s.sleepHours) }));
                showToast(
                  lang === 'si'
                    ? `"${s.title}" සුරැකුණා.`
                    : `Saved "${s.title}".`
                );
              }}
              onDeleteSession={(id) => setSessions((prev) => prev.filter((s) => s.id !== id))}
              plancheLadder={plancheLadder}
              setPlancheLadder={setPlancheLadder}
              onCopyDailyReport={handleCopyDailyReport}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              lang={lang}
            />
          )}
        </main>
      </div>

      {/* Global Take / Choose Photo Modal */}
      <ScanPhotoModal
        open={scanModalOpen}
        onClose={() => setScanModalOpen(false)}
        onSelectFile={handleModalSelectFile}
        onStartLiveCamera={handleModalLiveCamera}
        lang={lang}
      />

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0F0F12]/95 backdrop-blur-sm border-t border-[#222228] px-2 py-2 flex items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg transition cursor-pointer ${
                active ? 'text-white' : 'text-[#6E6E7A]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{t.nav[item.id]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

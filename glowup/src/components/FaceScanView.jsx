import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Focus,
  ScanFace,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Trash2,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Eye,
  Calendar,
  Wand2,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import RadarSpiderChart from './RadarSpiderChart';
import { METRIC_KEYS, RUKSHAN_PROFILE } from '../data/rukshanProfile';
import { analyzeFaceImage, ensureFaceModels } from '../utils/faceAnalyzer';
import { generateRoutineForScan } from '../utils/routineGenerator';

function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function FaceScanView({
  scans,
  routinePlanMeta,
  pendingScanRequest,
  onConsumePendingScan,
  onOpenScanModal,
  onAddScan,
  onApplyRoutineForScan,
  onGoToRoutine,
  onDeleteScan,
}) {
  const [selectedId, setSelectedId] = useState(scans[scans.length - 1]?.id || null);
  const [compareId, setCompareId] = useState(scans.length > 1 ? scans[scans.length - 2]?.id : '');
  const [showPotential, setShowPotential] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanningPreviewUrl, setScanningPreviewUrl] = useState(null);
  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [scanError, setScanError] = useState('');
  const [liveOverlay, setLiveOverlay] = useState(null);
  const [scanLabel, setScanLabel] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const galleryInputRef = useRef(null);
  const nativeCameraInputRef = useRef(null);
  const mobile = isMobileBrowser();

  useEffect(() => {
    // Pre-warm the 550KB local neural landmark models quietly
    setModelStatus('loading');
    ensureFaceModels()
      .then(() => setModelStatus('ready'))
      .catch(() => setModelStatus('error'));
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (scans.length > 0 && !scans.some((s) => s.id === selectedId)) {
      setSelectedId(scans[scans.length - 1].id);
    }
    if (scans.length > 1 && (!compareId || compareId === selectedId || !scans.some((s) => s.id === compareId))) {
      const idx = scans.findIndex((s) => s.id === selectedId);
      const fallback = idx > 0 ? scans[idx - 1] : scans[0];
      if (fallback && fallback.id !== selectedId) setCompareId(fallback.id);
    }
  }, [scans, selectedId, compareId]);

  const currentScan = scans.find((s) => s.id === selectedId) || scans[scans.length - 1];
  const previousScan = scans.find((s) => s.id === compareId && s.id !== currentScan?.id) || null;

  const generatedPreview = useMemo(
    () => (currentScan ? generateRoutineForScan(currentScan, []) : null),
    [currentScan]
  );
  const isActivePlan = Boolean(currentScan && routinePlanMeta?.scanId === currentScan.id);

  const overallDelta =
    currentScan && previousScan ? +(currentScan.overall - previousScan.overall).toFixed(1) : null;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const startCamera = async () => {
    setScanError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setScanError(
        'Camera permission blocked or unavailable on this browser — tap "Upload Photo" to scan a front selfie instead.'
      );
    }
  };

  const runAnalysis = async (sourceEl, customLabelOverride = '') => {
    setScanning(true);
    setScanError('');
    try {
      const result = await analyzeFaceImage(sourceEl);
      const today = new Date().toISOString().slice(0, 10);
      const finalLabel = (customLabelOverride || scanLabel).trim() || `Biometric Scan (${today})`;
      const newScan = {
        id: `scan-${Date.now()}`,
        date: today,
        label: finalLabel,
        isSeeded: false,
        overall: result.overall,
        potential: result.potential,
        scores: result.scores,
        potentialScores: result.potentialScores,
        insights: result.insights,
        metricsRaw: result.metricsRaw,
        thumbnailDataUrl: result.thumbnailDataUrl,
        notes: 'On-device 68-point facial landmark + skin/eye/hair pixel scan.',
      };
      setLiveOverlay(result.overlayDataUrl);
      const prevLatest = scans[scans.length - 1];
      onAddScan(newScan);
      setSelectedId(newScan.id);
      if (prevLatest) setCompareId(prevLatest.id);
      setScanLabel('');
    } catch (err) {
      setScanError(err?.message || 'Could not analyze photo. Try a well-lit front selfie.');
    } finally {
      setScanning(false);
      setScanningPreviewUrl(null);
    }
  };

  const processSelectedFile = (file, customLabelOverride = '') => {
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setScanningPreviewUrl(typeof dataUrl === 'string' ? dataUrl : null);
      const img = new Image();
      img.onload = () => runAnalysis(img, customLabelOverride);
      img.onerror = () => {
        setScanningPreviewUrl(null);
        setScanError('Unsupported image file. Please select a JPG or PNG selfie.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!pendingScanRequest) return;
    const req = pendingScanRequest;
    onConsumePendingScan?.();
    if (req.label) setScanLabel(req.label);
    if (req.file) {
      processSelectedFile(req.file, req.label || '');
    } else if (req.mode === 'liveCamera') {
      startCamera();
    }
  }, [pendingScanRequest]);

  const handleCaptureCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const c = document.createElement('canvas');
    c.width = video.videoWidth || 640;
    c.height = video.videoHeight || 800;
    const ctx = c.getContext('2d');
    // Un-mirror front selfie so landmarks match naturally
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    setScanningPreviewUrl(c.toDataURL('image/jpeg', 0.8));
    stopCamera();
    await runAnalysis(c);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processSelectedFile(file);
    e.target.value = '';
  };

  const handleTakePhotoClick = () => {
    if (cameraOpen) {
      stopCamera();
      return;
    }
    if (mobile) {
      nativeCameraInputRef.current?.click();
    } else {
      startCamera();
    }
  };

  // Days until next weekly check-in (7 days from latest scan)
  const latestDate = scans[scans.length - 1]?.date;
  let daysToNextScan = 7;
  if (latestDate) {
    const diffDays = Math.floor((Date.now() - new Date(latestDate).getTime()) / (1000 * 60 * 60 * 24));
    daysToNextScan = Math.max(0, 7 - diffDays);
  }

  return (
    <div className="space-y-5">
      {/* Top Scanner Action Header */}
      <div className="glass-card-gold rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-semibold">
              <ScanFace className="w-3.5 h-3.5" />
              <span>68-Point On-Device Biometric Face Scanner</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] tracking-normal normal-case">
                <ShieldCheck className="w-3 h-3" /> 100% Private &amp; Free
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
              Scan Your Face &amp; Track Weekly Gains
            </h2>
            <p className="text-xs sm:text-sm text-slate-300/80 mt-0.5">
              Scan any front selfie — APEX scores 7 facial features and automatically builds a custom 7-day routine for that exact face. Photos never leave your device.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleTakePhotoClick}
              disabled={scanning}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] font-bold text-sm transition cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {cameraOpen ? 'Close Camera' : 'Take Photo Now'}
            </button>
            <button
              onClick={() => galleryInputRef.current?.click()}
              disabled={scanning}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" />
              Choose Photo
            </button>
            {mobile && (
              <button
                onClick={cameraOpen ? stopCamera : startCamera}
                disabled={scanning}
                className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-xs transition cursor-pointer disabled:opacity-50"
              >
                <Focus className="w-3.5 h-3.5 text-[#2EE6A6]" />
                Live Guide
              </button>
            )}
            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleFileUpload}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Optional Scan Label + Model Ready Bar */}
        <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <input
            type="text"
            value={scanLabel}
            onChange={(e) => setScanLabel(e.target.value)}
            placeholder="Optional label (e.g. Week 3 After Taper Haircut)"
            className="w-full sm:max-w-xs px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D6B26E]/60"
          />
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  modelStatus === 'ready'
                    ? 'bg-emerald-400'
                    : modelStatus === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-400'
                }`}
              />
              {modelStatus === 'ready'
                ? 'Neural 68-Landmark Engine Ready'
                : modelStatus === 'loading'
                ? 'Loading local face models...'
                : 'Model load issue — refresh'}
            </span>
            <span className="hidden sm:inline text-white/15">|</span>
            <span className="flex items-center gap-1 text-[#D6B26E]">
              <Calendar className="w-3.5 h-3.5" />
              {daysToNextScan === 0 ? 'Weekly scan due today!' : `Next weekly scan in ${daysToNextScan}d`}
            </span>
          </div>
        </div>

        {/* Live Camera Viewfinder */}
        {cameraOpen && (
          <div className="mt-4 relative rounded-2xl overflow-hidden bg-black border border-[#D6B26E]/40 max-w-sm mx-auto">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full aspect-[3/4] object-cover scale-x-[-1]"
            />
            {/* Framing guide oval */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-64 rounded-[50%] border-2 border-dashed border-[#2EE6A6]/75 shadow-[0_0_0_9999px_rgba(7,9,13,0.45)]" />
            </div>
            <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
              <span className="text-[11px] bg-black/70 px-2.5 py-1 rounded-lg text-slate-200">
                Look straight • Natural light
              </span>
              <button
                onClick={handleCaptureCamera}
                className="px-4 py-2 rounded-xl bg-[#2EE6A6] text-[#07090D] font-bold text-xs cursor-pointer hover:bg-emerald-300"
              >
                Capture &amp; Scan
              </button>
            </div>
          </div>
        )}

        {/* Scanning Animation */}
        {scanning && (
          <div className="mt-4 relative overflow-hidden rounded-xl bg-[#0B0F17] border border-[#2EE6A6]/40 p-5 text-center">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#2EE6A6] to-transparent animate-scan-sweep" />
            {scanningPreviewUrl ? (
              <div className="relative w-32 h-32 mx-auto rounded-2xl overflow-hidden border-2 border-[#2EE6A6]/60 mb-3">
                <img
                  src={scanningPreviewUrl}
                  alt="Scanning face"
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-x-0 top-0 h-1 bg-[#2EE6A6] shadow-[0_0_12px_#2EE6A6] animate-scan-sweep" />
              </div>
            ) : (
              <RefreshCw className="w-7 h-7 text-[#2EE6A6] animate-spin mx-auto" />
            )}
            <p className="text-sm font-semibold text-white mt-1">
              Scanning 68 Facial Landmarks &amp; Building Your Custom Routine...
            </p>
            <p className="text-xs text-slate-400 mt-1">Running 100% locally in your browser</p>
          </div>
        )}

        {scanError && (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{scanError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleTakePhotoClick}
                className="px-2.5 py-1 rounded-lg bg-[#D6B26E] text-[#090C11] font-bold text-[11px] cursor-pointer"
              >
                Take Photo
              </button>
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-semibold text-[11px] cursor-pointer"
              >
                Choose Photo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Results Grid: Spider Graph + Scoreboard & Biometric Preview */}
      {currentScan && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: Dual-Layer Spider Chart */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-bold text-white">Weekly Biometric Spider Graph</h3>
                <p className="text-xs text-slate-400">
                  Vibrant = This Week • Muted low-color = Previous Week
                </p>
              </div>
              <button
                onClick={() => setShowPotential((v) => !v)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  showPotential
                    ? 'bg-[#D6B26E]/15 border-[#D6B26E]/45 text-[#F2D9A2]'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                {showPotential ? '✓ Potential Ring ON' : '+ Show Potential Ring'}
              </button>
            </div>

            {/* Compare Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  This Week (Active)
                </label>
                <select
                  value={currentScan.id}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#090D14] border border-[#2EE6A6]/35 text-xs text-white focus:outline-none"
                >
                  {scans.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.overall.toFixed(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  Compare Against (Low Color)
                </label>
                <select
                  value={previousScan?.id || ''}
                  onChange={(e) => setCompareId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#090D14] border border-white/10 text-xs text-slate-300 focus:outline-none"
                >
                  <option value="">None (Single Scan)</option>
                  {scans
                    .filter((s) => s.id !== currentScan.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.overall.toFixed(1)}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <RadarSpiderChart
              currentScores={currentScan.scores}
              previousScores={previousScan?.scores || null}
              potentialScores={currentScan.potentialScores}
              showPotential={showPotential}
            />
          </div>

          {/* RIGHT: Overall Rating, Achievable Potential & Visual Preview */}
          <div className="lg:col-span-5 space-y-4">
            {/* Overall + Potential KPI Card */}
            <div className="glass-card rounded-2xl p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#090D14] border border-white/8 p-3.5">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    Overall Score
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl font-extrabold text-white font-mono-num">
                      {currentScan.overall.toFixed(1)}
                    </span>
                    <span className="text-xs text-slate-500 font-mono-num">/10</span>
                  </div>
                  {overallDelta != null && (
                    <div
                      className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold font-mono-num px-2 py-0.5 rounded-md ${
                        overallDelta > 0
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : overallDelta < 0
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      {overallDelta >= 0 ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {overallDelta > 0 ? `+${overallDelta}` : overallDelta} vs prev
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-gradient-to-br from-[#231C11] to-[#0D111A] border border-[#D6B26E]/35 p-3.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#D6B26E] font-semibold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Real Potential
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl font-extrabold text-[#F5DFAF] font-mono-num">
                      {currentScan.potential.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#D6B26E]/70 font-mono-num">/10</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-[#E6CB94]/90 font-medium">
                    +{(currentScan.potential - currentScan.overall).toFixed(1)} pts controllable upside
                  </div>
                </div>
              </div>

              {/* Raw Biometric Readouts when scanned via camera/photo */}
              {currentScan.metricsRaw && (
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="rounded-lg bg-white/[0.03] px-2.5 py-2 text-center">
                    <div className="text-[10px] text-slate-400">Symmetry</div>
                    <div className="text-sm font-bold text-[#2EE6A6] font-mono-num">
                      {currentScan.metricsRaw.symmetryPct}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] px-2.5 py-2 text-center">
                    <div className="text-[10px] text-slate-400">Eye Rest</div>
                    <div className="text-sm font-bold text-sky-300 font-mono-num">
                      {currentScan.metricsRaw.restPercent}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/[0.03] px-2.5 py-2 text-center">
                    <div className="text-[10px] text-slate-400">Jaw Ratio</div>
                    <div className="text-sm font-bold text-[#D6B26E] font-mono-num">
                      {currentScan.metricsRaw.jawToCheek}%
                    </div>
                  </div>
                </div>
              )}

              {/* Key Insights */}
              <div className="mt-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Biometric Findings
                </h4>
                {(currentScan.insights || []).map((line, i) => (
                  <div
                    key={i}
                    className="text-xs text-slate-300 bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-2 leading-relaxed"
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>

            {/* Mesh Overlay OR Achievable Potential Target Card */}
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D6B26E] flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  {liveOverlay ? 'Your 68-Point Biometric Scan' : 'Your Realistic Potential Target'}
                </span>
                <div className="flex items-center gap-2">
                  {onOpenScanModal && (
                    <button
                      onClick={onOpenScanModal}
                      className="text-[11px] font-semibold text-[#2EE6A6] hover:underline cursor-pointer"
                    >
                      New Photo
                    </button>
                  )}
                  {liveOverlay && (
                    <button
                      onClick={() => setLiveOverlay(null)}
                      className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      Potential View
                    </button>
                  )}
                </div>
              </div>
              <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black aspect-[4/3]">
                <img
                  src={liveOverlay || currentScan.thumbnailDataUrl || RUKSHAN_PROFILE.potentialImage}
                  alt={liveOverlay ? '68-point facial landmark scan' : 'Rukshan realistic potential target'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 right-2 bg-black/75 backdrop-blur-sm rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200">
                  {liveOverlay
                    ? '68 neural landmarks mapped locally — jawline, symmetry axis, eye tilt & skin zones.'
                    : 'Same real bone structure — upgraded purely via tapered curls, flat 3–4mm goatee, 7h+ sleep, matte skin & shoulders.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Generated Face-Specific Routine Card */}
      {currentScan && generatedPreview && (
        <div className="glass-card-gold rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-bold flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5" /> Auto-Built Routine For This Face
                </span>
                {isActivePlan ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Active in Routine Tab
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[10px] font-bold">
                    Preview Only
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white mt-1">
                {generatedPreview.planMeta.headline}
              </h3>
              <p className="text-xs text-slate-300/85 mt-0.5">
                Every time you scan a face, APEX finds the 3 lowest-scoring areas and upgrades your timed daily schedule &amp; alerts to fix them first.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isActivePlan && (
                <button
                  onClick={() => onApplyRoutineForScan?.(currentScan)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] font-bold text-xs cursor-pointer transition"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Use This Face’s Routine
                </button>
              )}
              <button
                onClick={onGoToRoutine}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2EE6A6] hover:bg-emerald-300 text-[#07090D] font-bold text-xs cursor-pointer transition"
              >
                Open My Custom Routine <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Top 3 Priority Targets detected on this face */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
            {generatedPreview.planMeta.topPriorities.map((p) => (
              <div
                key={p.key}
                className="rounded-xl bg-[#090D14]/90 border border-[#D6B26E]/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#D6B26E]/20 text-[#F5DFAF] text-[10px] font-bold uppercase tracking-wider">
                    Priority #{p.rank}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-white">
                    {p.score.toFixed(1)}{' '}
                    <span className="text-[#2EE6A6]">→ {p.target.toFixed(1)}</span>
                  </span>
                </div>
                <div className="text-sm font-bold text-white mt-1.5">{p.label}</div>
                <p className="text-[11px] text-slate-300/85 mt-1 leading-relaxed">
                  {p.actionSummary}
                </p>
              </div>
            ))}
          </div>

          {/* Sample Top Tailored Routine Steps */}
          <div className="mt-4 pt-3.5 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-300">
                Top Personalized Steps Added To Your Schedule
              </span>
              <span className="text-[11px] text-slate-400">
                Strengths on maintain mode:{' '}
                <strong className="text-[#2EE6A6]">
                  {generatedPreview.planMeta.strengths
                    .map((s) => `${s.label} (${s.score.toFixed(1)})`)
                    .join(' • ')}
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {generatedPreview.routines
                .filter((r) => r.priority === 'critical' || r.priority === 'focus')
                .slice(0, 4)
                .map((step) => (
                  <div
                    key={step.id}
                    className="rounded-xl bg-black/45 border border-white/[0.08] p-3 flex items-start gap-2.5"
                  >
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2EE6A6]/15 text-[#2EE6A6] font-mono-num text-[10px] font-bold shrink-0 mt-0.5">
                      <Clock className="w-3 h-3" /> {step.time}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{step.title}</div>
                      {step.whyForThisFace && (
                        <div className="text-[11px] text-[#E6CB94]/90 mt-0.5 leading-snug">
                          {step.whyForThisFace}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Detailed Feature-by-Feature Score Breakdown */}
      {currentScan && (
        <div className="glass-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h3 className="text-base font-bold text-white">Every Feature Rated — Weekly Change</h3>
              <p className="text-xs text-slate-400">
                Exact scores across Eyes, Jawline, Hair, Cheeks, Nose, Lips &amp; Symmetry
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {METRIC_KEYS.map((m) => {
              const now = currentScan.scores[m.key];
              const prev = previousScan?.scores?.[m.key];
              const pot = currentScan.potentialScores?.[m.key] ?? 8.5;
              const delta = prev != null ? +(now - prev).toFixed(1) : null;
              return (
                <div
                  key={m.key}
                  className="rounded-xl bg-[#090D14] border border-white/[0.07] p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">{m.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{m.focus}</div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-lg font-extrabold text-white">{now.toFixed(1)}</div>
                      {delta != null && (
                        <div
                          className={`text-[11px] font-semibold ${
                            delta > 0 ? 'text-emerald-400' : delta < 0 ? 'text-amber-400' : 'text-slate-500'
                          }`}
                        >
                          {delta > 0 ? `+${delta} ↑` : delta < 0 ? `${delta} ↓` : '0.0'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Dual progress bar: current (emerald) inside potential (gold marker) */}
                  <div className="mt-3">
                    <div className="relative h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#D6B26E]/25 rounded-full"
                        style={{ width: `${pot * 10}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#2EE6A6] to-[#38BDF8] rounded-full transition-all duration-500"
                        style={{ width: `${now * 10}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono-num mt-1">
                      <span>{prev != null ? `Last wk: ${prev.toFixed(1)}` : 'Baseline'}</span>
                      <span className="text-[#D6B26E]">Target: {pot.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scan History Strip */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <h3 className="text-sm font-bold text-white mb-3">Saved Weekly Scan History ({scans.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[...scans].reverse().map((s) => (
            <div
              key={s.id}
              onClick={() => {
                setSelectedId(s.id);
                setLiveOverlay(null);
              }}
              className={`rounded-xl p-3 border transition cursor-pointer flex items-center gap-3 ${
                s.id === currentScan?.id
                  ? 'bg-[#141C28] border-[#2EE6A6]/50'
                  : 'bg-[#090D14] border-white/[0.07] hover:border-white/20'
              }`}
            >
              <div className="w-12 h-12 rounded-lg overflow-hidden bg-white/5 shrink-0 flex items-center justify-center border border-white/10">
                {s.thumbnailDataUrl ? (
                  <img src={s.thumbnailDataUrl} alt={s.label} className="w-full h-full object-cover" />
                ) : (
                  <ScanFace className="w-5 h-5 text-[#D6B26E]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{s.label}</div>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  {s.date} • Overall <span className="text-[#2EE6A6] font-bold">{s.overall.toFixed(1)}</span>
                </div>
              </div>
              {scans.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteScan(s.id);
                  }}
                  title="Delete scan"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

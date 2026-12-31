import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  Focus,
  TrendingUp,
  TrendingDown,
  Trash2,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Scissors,
  User,
  X,
} from 'lucide-react';
import RadarSpiderChart from './RadarSpiderChart';
import { METRIC_KEYS } from '../data/rukshanProfile';
import {
  analyzeFaceImage,
  analyzeSideProfileImage,
  mergeFrontAndSideAnalysis,
  ensureFaceModels,
  getFaceArchetype,
  getHairstyleGuide,
} from '../utils/faceAnalyzer';
import { generateRoutineForScan } from '../utils/routineGenerator';
import { getT } from '../i18n/translations';

function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function FaceScanView({
  scans,
  isRukshanDevice,
  routinePlanMeta,
  pendingScanRequest,
  onConsumePendingScan,
  onOpenScanModal,
  onAddScan,
  onApplyRoutineForScan,
  onGoToRoutine,
  onDeleteScan,
  lang = 'en',
}) {
  const t = getT(lang);
  const si = lang === 'si';
  const [selectedId, setSelectedId] = useState(scans[scans.length - 1]?.id || null);
  const [compareId, setCompareId] = useState(scans.length > 1 ? scans[scans.length - 2]?.id : '');
  const [showPotential, setShowPotential] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanningPreviewUrl, setScanningPreviewUrl] = useState(null);
  const [modelStatus, setModelStatus] = useState('idle');
  const [scanError, setScanError] = useState('');
  const [liveOverlay, setLiveOverlay] = useState(null);
  const [scanLabel, setScanLabel] = useState('');
  const [stagedFront, setStagedFront] = useState(null); // { file, previewUrl }
  const [stagedSide, setStagedSide] = useState(null);   // { file, previewUrl }
  const [cameraTarget, setCameraTarget] = useState('front');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const frontGalleryRef = useRef(null);
  const frontCamRef = useRef(null);
  const sideGalleryRef = useRef(null);
  const sideCamRef = useRef(null);
  const mobile = isMobileBrowser();

  useEffect(() => {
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
    if (
      scans.length > 1 &&
      (!compareId || compareId === selectedId || !scans.some((s) => s.id === compareId))
    ) {
      const idx = scans.findIndex((s) => s.id === selectedId);
      const fallback = idx > 0 ? scans[idx - 1] : scans[0];
      if (fallback && fallback.id !== selectedId) setCompareId(fallback.id);
    }
  }, [scans, selectedId, compareId]);

  const currentScan = scans.find((s) => s.id === selectedId) || scans[scans.length - 1] || null;
  const previousScan = scans.find((s) => s.id === compareId && s.id !== currentScan?.id) || null;

  const generatedPreview = useMemo(
    () => (currentScan ? generateRoutineForScan(currentScan, [], lang) : null),
    [currentScan, lang]
  );
  const isActivePlan = Boolean(currentScan && routinePlanMeta?.scanId === currentScan.id);

  const currentArchetype = currentScan ? getFaceArchetype(currentScan.overall, lang) : null;
  const potentialArchetype = currentScan ? getFaceArchetype(currentScan.potential, lang) : null;
  const hairGuide = currentScan
    ? getHairstyleGuide(currentScan.faceShape || 'diamond', lang)
    : null;

  const overallDelta =
    currentScan && previousScan ? +(currentScan.overall - previousScan.overall).toFixed(1) : null;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const startCamera = async (target = 'front') => {
    setCameraTarget(target);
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
        si
          ? 'කැමරාවට අවසර නැත — "ගැලරියෙන් තෝරන්න" භාවිතා කරන්න.'
          : 'Camera permission blocked — choose a photo from your gallery instead.'
      );
    }
  };

  const loadImageFromFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        const img = new Image();
        img.onload = () => resolve({ img, dataUrl });
        img.onerror = () => reject(new Error('Unsupported image file. Please select a JPG or PNG photo.'));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error('Could not read the selected image file.'));
      reader.readAsDataURL(file);
    });

  const runAnalysis = async (frontSourceEl, sideSourceEl = null, customLabelOverride = '') => {
    setScanning(true);
    setScanError('');
    try {
      const frontResult = await analyzeFaceImage(frontSourceEl);
      let finalResult = frontResult;
      if (sideSourceEl) {
        const sideResult = await analyzeSideProfileImage(sideSourceEl);
        finalResult = mergeFrontAndSideAnalysis(frontResult, sideResult);
      }

      const today = new Date().toISOString().slice(0, 10);
      const finalLabel =
        (customLabelOverride || scanLabel).trim() ||
        (finalResult.hasSideProfile
          ? si
            ? `ඉදිරිපස + පැති ස්කෑන් (${today})`
            : `Front + Side Check-In (${today})`
          : si
          ? `මුහුණු ස්කෑන් (${today})`
          : `Face Check-In (${today})`);

      const newScan = {
        id: `scan-${Date.now()}`,
        date: today,
        label: finalLabel,
        isSeeded: false,
        hasSideProfile: Boolean(finalResult.hasSideProfile),
        overall: finalResult.overall,
        potential: finalResult.potential,
        faceShape: finalResult.faceShape,
        scores: finalResult.scores,
        potentialScores: finalResult.potentialScores,
        insights: finalResult.insights,
        metricsRaw: finalResult.metricsRaw,
        thumbnailDataUrl: finalResult.thumbnailDataUrl,
        portraitDataUrl: finalResult.portraitDataUrl,
        sidePortraitDataUrl: finalResult.sidePortraitDataUrl || null,
        sideMetrics: finalResult.sideMetrics || null,
      };
      setLiveOverlay(finalResult.overlayDataUrl);
      const prevLatest = scans[scans.length - 1];
      onAddScan(newScan);
      setSelectedId(newScan.id);
      if (prevLatest) setCompareId(prevLatest.id);
      setScanLabel('');
      setStagedFront(null);
      setStagedSide(null);
    } catch (err) {
      setScanError(
        err?.message ||
          (si
            ? 'ඉදිරිපස මුහුණ පැහැදිලිව හඳුනාගත නොහැකි විය. හොඳ ආලෝකයේ කෙළින් බලා ගත් ඡායාරූපයක් භාවිතා කරන්න.'
            : 'Could not detect a clear front face. Try even daylight facing straight ahead.')
      );
    } finally {
      setScanning(false);
      setScanningPreviewUrl(null);
    }
  };

  const processPhotoFiles = async (frontFile, sideFile = null, customLabelOverride = '') => {
    if (!frontFile) return;
    setScanError('');
    try {
      const frontLoaded = await loadImageFromFile(frontFile);
      setScanningPreviewUrl(frontLoaded.dataUrl);
      const sideLoaded = sideFile ? await loadImageFromFile(sideFile) : null;
      await runAnalysis(frontLoaded.img, sideLoaded?.img || null, customLabelOverride);
    } catch (err) {
      setScanningPreviewUrl(null);
      setScanError(err?.message || 'Unsupported image file. Please select a JPG or PNG photo.');
    }
  };

  useEffect(() => {
    if (!pendingScanRequest) return;
    const req = pendingScanRequest;
    onConsumePendingScan?.();
    if (req.label) setScanLabel(req.label);
    if (req.frontFile) {
      processPhotoFiles(req.frontFile, req.sideFile || null, req.label || '');
    } else if (req.file) {
      processPhotoFiles(req.file, null, req.label || '');
    } else if (req.mode === 'liveCamera') {
      startCamera('front');
    }
  }, [pendingScanRequest]);

  const handleCaptureCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const c = document.createElement('canvas');
    c.width = video.videoWidth || 640;
    c.height = video.videoHeight || 800;
    const ctx = c.getContext('2d');
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.86);
    stopCamera();

    // Convert canvas to File so it stages cleanly alongside front/side
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], `${cameraTarget}-photo.jpg`, { type: 'image/jpeg' });
    if (cameraTarget === 'front') {
      setStagedFront({ file, previewUrl: dataUrl });
    } else {
      setStagedSide({ file, previewUrl: dataUrl });
    }
  };

  const stagePickedFile = (file, slot) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === 'string' ? reader.result : null;
      if (slot === 'front') setStagedFront({ file, previewUrl });
      else setStagedSide({ file, previewUrl });
    };
    reader.readAsDataURL(file);
  };

  const handleFrontUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) stagePickedFile(file, 'front');
    e.target.value = '';
  };

  const handleSideUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) stagePickedFile(file, 'side');
    e.target.value = '';
  };

  const handleTakePhotoClick = (slot = 'front') => {
    if (cameraOpen) {
      stopCamera();
      return;
    }
    if (mobile) {
      (slot === 'front' ? frontCamRef : sideCamRef).current?.click();
    } else {
      startCamera(slot);
    }
  };

  const latestDate = scans[scans.length - 1]?.date;
  let daysToNextScan = 7;
  if (latestDate) {
    const diffDays = Math.floor((Date.now() - new Date(latestDate).getTime()) / (1000 * 60 * 60 * 24));
    daysToNextScan = Math.max(0, 7 - diffDays);
  }

  const previewPhotoUrl =
    liveOverlay ||
    currentScan?.thumbnailDataUrl ||
    (isRukshanDevice ? '/assets/potential.jpg' : null);

  return (
    <div className="space-y-4">
      {/* Scanner Controls — Front Photo + Side Profile Photo */}
      <div className="surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold text-white tracking-tight">
              {si ? 'ඉදිරිපස + පැති මුහුණු ස්කෑන්' : 'Front + Side Profile Check-In'}
            </h1>
            <p className="text-xs text-[#8E8E98] mt-0.5 leading-relaxed">
              {si
                ? 'ඉදිරිපස සහ පැති ඡායාරූප දෙකම එක් කරන්න — හනු දාරය, නාසය, ඉරියව්ව සහ කොණ්ඩා විලාසිතා වඩාත් නිවැරදිව ලැබේ.'
                : 'Add a Front photo + Side profile photo in daylight to score jawline, posture, symmetry, face shape, and hairstyle match.'}
            </p>
          </div>
          {mobile && (
            <button
              onClick={cameraOpen ? stopCamera : () => startCamera('front')}
              disabled={scanning}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-2 rounded-xl bg-transparent hover:bg-[#1D1D22] border border-[#2C2C34] text-[#A1A1AA] hover:text-white font-medium text-xs transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Focus className="w-3.5 h-3.5" />
              {cameraOpen ? t.scan.closeCamera : t.scan.liveGuide}
            </button>
          )}
        </div>

        {/* Hidden file inputs for Front & Side */}
        <input ref={frontCamRef} type="file" accept="image/*" capture="user" onChange={handleFrontUpload} className="hidden" />
        <input ref={frontGalleryRef} type="file" accept="image/*" onChange={handleFrontUpload} className="hidden" />
        <input ref={sideCamRef} type="file" accept="image/*" capture="user" onChange={handleSideUpload} className="hidden" />
        <input ref={sideGalleryRef} type="file" accept="image/*" onChange={handleSideUpload} className="hidden" />

        {/* 2-Card Front & Side Photo Picker */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Card 1: Front Photo */}
          <div
            className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${
              stagedFront ? 'bg-[#13221C] border-[#2B5946]' : 'bg-[#111114] border-[#24242C]'
            }`}
          >
            <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#1A1A1F] border border-[#2B2B33] shrink-0 flex items-center justify-center">
              {stagedFront?.previewUrl ? (
                <>
                  <img src={stagedFront.previewUrl} alt="Front" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setStagedFront(null)}
                    className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/80 text-white cursor-pointer"
                    aria-label="Clear front"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <User className="w-6 h-6 text-[#63636E]" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-white">
                    {si ? '1. ඉදිරිපස ඡායාරූපය' : '1. Front photo'}
                  </div>
                  <div className="text-[11px] text-[#8E8E98]">
                    {si ? 'කෙළින් බලා (අනිවාර්යයි)' : 'Straight ahead (required)'}
                  </div>
                </div>
                {stagedFront && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#34D399]">
                    <Check className="w-3 h-3" /> {si ? 'හරි' : 'Ready'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleTakePhotoClick('front')}
                  disabled={scanning}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" /> {t.scan.takePhoto}
                </button>
                <button
                  onClick={() => frontGalleryRef.current?.click()}
                  disabled={scanning}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-white font-medium text-[11px] cursor-pointer disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> {t.scan.choosePhoto}
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Side Profile Photo */}
          <div
            className={`rounded-xl border p-3.5 flex items-center gap-3.5 ${
              stagedSide ? 'bg-[#13221C] border-[#2B5946]' : 'bg-[#111114] border-[#24242C]'
            }`}
          >
            <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-[#1A1A1F] border border-[#2B2B33] shrink-0 flex items-center justify-center">
              {stagedSide?.previewUrl ? (
                <>
                  <img src={stagedSide.previewUrl} alt="Side profile" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setStagedSide(null)}
                    className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/80 text-white cursor-pointer"
                    aria-label="Clear side"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <User className="w-6 h-6 text-[#63636E] scale-x-75" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-white">
                    {si ? '2. පැති ඡායාරූපය' : '2. Side profile'}
                  </div>
                  <div className="text-[11px] text-[#8E8E98]">
                    {si ? '90° පැත්තට හැරී (හනු & ඉරියව්ව)' : 'Turn 90° side (jaw & posture)'}
                  </div>
                </div>
                {stagedSide && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#34D399]">
                    <Check className="w-3 h-3" /> {si ? 'හරි' : 'Ready'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleTakePhotoClick('side')}
                  disabled={scanning}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5" /> {t.scan.takePhoto}
                </button>
                <button
                  onClick={() => sideGalleryRef.current?.click()}
                  disabled={scanning}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-white font-medium text-[11px] cursor-pointer disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> {t.scan.choosePhoto}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Label + Analyze Trigger */}
        <div className="pt-3 border-t border-[#24242A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <input
            type="text"
            value={scanLabel}
            onChange={(e) => setScanLabel(e.target.value)}
            placeholder={t.scan.labelPlaceholder}
            className="w-full sm:max-w-xs px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#26262E] text-xs text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#52525B]"
          />
          <div className="flex flex-wrap items-center gap-3">
            {stagedFront && (
              <button
                onClick={() => processPhotoFiles(stagedFront.file, stagedSide?.file || null)}
                disabled={scanning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#34D399] hover:bg-[#2cc08b] text-[#0B0B0D] font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                {stagedSide
                  ? si
                    ? 'ඉදිරිපස + පැති ස්කෑන් කරන්න'
                    : 'Analyze Front + Side'
                  : si
                  ? 'ඉදිරිපස ස්කෑන් කරන්න'
                  : 'Analyze Front Photo'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="flex items-center gap-3 text-[11px] text-[#8E8E98]">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    modelStatus === 'ready'
                      ? 'bg-[#34D399]'
                      : modelStatus === 'loading'
                      ? 'bg-[#E5A95E] animate-pulse'
                      : 'bg-[#F87171]'
                  }`}
                />
                {modelStatus === 'ready'
                  ? t.scan.engineReady
                  : modelStatus === 'loading'
                  ? t.scan.engineLoading
                  : t.scan.engineError}
              </span>
              {scans.length > 0 && (
                <>
                  <span className="text-[#2E2E36]">|</span>
                  <span>{daysToNextScan === 0 ? t.scan.dueToday : t.scan.nextScanIn(daysToNextScan)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {cameraOpen && (
          <div className="mt-4 relative rounded-xl overflow-hidden bg-black border border-[#2E2E36] max-w-sm mx-auto">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full aspect-[3/4] object-cover scale-x-[-1]"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-64 rounded-[50%] border border-dashed border-white/70 shadow-[0_0_0_9999px_rgba(11,11,13,0.48)]" />
            </div>
            <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
              <span className="text-[11px] bg-black/70 px-2.5 py-1 rounded-lg text-[#E4E4E7]">
                {cameraTarget === 'side'
                  ? si
                    ? 'පැත්තට 90° හැරෙන්න • සමබර ආලෝකය'
                    : 'Turn 90° side profile • Even daylight'
                  : t.scan.lookStraight}
              </span>
              <button
                onClick={handleCaptureCamera}
                className="px-4 py-2 rounded-xl bg-[#FAFAFA] text-[#0B0B0D] font-semibold text-xs cursor-pointer hover:bg-[#E4E4E7]"
              >
                {t.scan.captureBtn}
              </button>
            </div>
          </div>
        )}

        {scanning && (
          <div className="mt-4 rounded-xl bg-[#111114] border border-[#2A2A32] p-5 text-center">
            {scanningPreviewUrl ? (
              <div className="relative w-28 h-28 mx-auto rounded-xl overflow-hidden border border-[#3F3F46] mb-3">
                <img
                  src={scanningPreviewUrl}
                  alt="Scanning"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-x-0 top-0 h-0.5 bg-[#34D399] animate-scan-line" />
              </div>
            ) : (
              <RefreshCw className="w-6 h-6 text-[#A1A1AA] animate-spin mx-auto mb-2" />
            )}
            <p className="text-sm font-medium text-white">{t.scan.scanningTitle}</p>
            <p className="text-xs text-[#8E8E98] mt-0.5">{t.scan.scanningSub}</p>
          </div>
        )}

        {scanError && (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl bg-[#2A1618] border border-[#5B262A] p-3 text-xs text-[#FCA5A5]">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
              <span>{scanError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleTakePhotoClick('front')}
                className="px-2.5 py-1.5 rounded-lg bg-[#FAFAFA] text-[#0B0B0D] font-semibold text-[11px] cursor-pointer"
              >
                {t.scan.takePhoto}
              </button>
              <button
                onClick={() => frontGalleryRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white font-medium text-[11px] cursor-pointer"
              >
                {t.scan.choosePhoto}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Empty state for brand-new shared visitors */}
      {!currentScan && !scanning && (
        <div className="surface rounded-2xl p-8 text-center">
          <h2 className="text-base font-semibold text-white">
            {si ? 'ඔබේ පළමු මුහුණු ස්කෑන් එක ගන්න' : 'Take your first face scan'}
          </h2>
          <p className="text-xs text-[#8E8E98] mt-1.5 max-w-md mx-auto leading-relaxed">
            {si
              ? 'දිවා ආලෝකයේ කෙළින් බලා ඡායාරූපයක් ගන්න හෝ ගැලරියෙන් තෝරන්න — ඔබේ ලකුණු, මට්ටම (MTN / HTN / Chad / True Adam), මුහුණේ හැඩයට ගැලපෙන කොණ්ඩා විලාසිතා සහ දිනචර්යාව එසැණින් සෑදේ.'
              : 'Snap or upload a front selfie in natural light to get your score, tier (MTN / HTN / Chad / True Adam), detected face shape + best hairstyles, and a tailored daily routine.'}
          </p>
        </div>
      )}

      {/* Spider Chart + Scoreboard */}
      {currentScan && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-white">{t.scan.spiderTitle}</h2>
                <p className="text-xs text-[#8E8E98]">{t.scan.spiderSub}</p>
              </div>
              <button
                onClick={() => setShowPotential((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  showPotential
                    ? 'bg-[#1D1D22] border-[#E5A95E]/50 text-[#E5A95E]'
                    : 'bg-transparent border-[#2A2A32] text-[#8E8E98]'
                }`}
              >
                {showPotential ? t.scan.potentialOn : t.scan.potentialOff}
              </button>
            </div>

            {scans.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                <div>
                  <label className="block text-[11px] text-[#8E8E98] mb-1">{t.scan.activeScan}</label>
                  <select
                    value={currentScan.id}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white focus:outline-none"
                  >
                    {scans.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} — {s.overall.toFixed(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#8E8E98] mb-1">{t.scan.compareScan}</label>
                  <select
                    value={previousScan?.id || ''}
                    onChange={(e) => setCompareId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-[#D4D4D8] focus:outline-none"
                  >
                    <option value="">{t.scan.noneSingle}</option>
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
            )}

            <RadarSpiderChart
              currentScores={currentScan.scores}
              previousScores={previousScan?.scores || null}
              potentialScores={currentScan.potentialScores}
              showPotential={showPotential}
              lang={lang}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Scoreboard + Face Archetype Tier */}
            <div className="surface rounded-2xl p-5">
              {currentArchetype && (
                <div className="flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-[#24242A]">
                  <div>
                    <div className="text-[11px] text-[#8E8E98]">
                      {si ? 'වර්තමාන මට්ටම' : 'Current face tier'}
                    </div>
                    <div className="text-lg font-bold mt-0.5" style={{ color: currentArchetype.color }}>
                      {currentArchetype.name}
                    </div>
                  </div>
                  {potentialArchetype && (
                    <div className="text-right">
                      <div className="text-[11px] text-[#8E8E98]">
                        {si ? 'Potential මට්ටම' : 'Potential tier'}
                      </div>
                      <div className="text-sm font-semibold text-[#E5A95E] mt-0.5">
                        → {potentialArchetype.name}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#24242A]">
                <div>
                  <span className="text-xs text-[#8E8E98]">{t.scan.overallScore}</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-4xl font-bold text-white font-mono-num">
                      {currentScan.overall.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#71717A] font-mono-num">/10</span>
                  </div>
                  {overallDelta != null && (
                    <div
                      className={`mt-1 inline-flex items-center gap-1 text-xs font-mono-num font-medium ${
                        overallDelta >= 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'
                      }`}
                    >
                      {overallDelta >= 0 ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {overallDelta > 0 ? `+${overallDelta}` : overallDelta} {t.dashboard.vsLastWk}
                    </div>
                  )}
                </div>

                <div className="border-l border-[#24242A] pl-4">
                  <span className="text-xs text-[#8E8E98]">{t.scan.potentialScore}</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-4xl font-bold text-[#E4E4E7] font-mono-num">
                      {currentScan.potential.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#71717A] font-mono-num">/10</span>
                  </div>
                  <div className="mt-1 text-xs text-[#E5A95E]">
                    {t.scan.upside((currentScan.potential - currentScan.overall).toFixed(1))}
                  </div>
                </div>
              </div>

              {currentScan.metricsRaw && (
                <div className="grid grid-cols-3 gap-2 py-3.5 border-b border-[#24242A] text-center">
                  <div>
                    <div className="text-[11px] text-[#8E8E98]">{t.scan.symmetry}</div>
                    <div className="text-sm font-semibold text-white font-mono-num mt-0.5">
                      {currentScan.metricsRaw.symmetryPct}%
                    </div>
                  </div>
                  <div className="border-x border-[#24242A]">
                    <div className="text-[11px] text-[#8E8E98]">{t.scan.eyeRest}</div>
                    <div className="text-sm font-semibold text-white font-mono-num mt-0.5">
                      {currentScan.metricsRaw.restPercent}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8E8E98]">
                      {currentScan.metricsRaw.posturePct
                        ? si
                          ? 'පැති ඉරියව්ව'
                          : 'Side Posture'
                        : t.scan.jawRatio}
                    </div>
                    <div className="text-sm font-semibold text-white font-mono-num mt-0.5">
                      {currentScan.metricsRaw.posturePct
                        ? `${currentScan.metricsRaw.posturePct}%`
                        : `${currentScan.metricsRaw.jawToCheek}%`}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-3.5 space-y-2">
                <div className="text-xs font-medium text-[#9898A3]">{t.scan.findings}</div>
                {(currentScan.insights || []).map((line, i) => (
                  <p
                    key={i}
                    className="text-xs text-[#D4D4D8] leading-relaxed pl-3 border-l-2 border-[#2E2E36]"
                  >
                    {line}
                  </p>
                ))}
              </div>
            </div>

            {previewPhotoUrl && (
              <div className="surface rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2.5 gap-2">
                  <span className="text-xs font-medium text-[#D4D4D8]">
                    {currentScan.sidePortraitDataUrl
                      ? si
                        ? 'ඉදිරිපස + පැති ඡායාරූප'
                        : 'Front + Side Profile'
                      : liveOverlay || currentScan.thumbnailDataUrl
                      ? t.scan.meshTitle
                      : t.scan.targetTitle}
                  </span>
                  <div className="flex items-center gap-3">
                    {onOpenScanModal && (
                      <button
                        onClick={onOpenScanModal}
                        className="text-xs text-white hover:underline cursor-pointer"
                      >
                        {t.scan.newPhoto}
                      </button>
                    )}
                    {liveOverlay && isRukshanDevice && (
                      <button
                        onClick={() => setLiveOverlay(null)}
                        className="text-xs text-[#8E8E98] hover:text-white cursor-pointer"
                      >
                        {t.scan.showTarget}
                      </button>
                    )}
                  </div>
                </div>
                {currentScan.sidePortraitDataUrl ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative rounded-xl overflow-hidden border border-[#24242A] bg-black aspect-square">
                      <img src={previewPhotoUrl} alt="Front scan" className="w-full h-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white">
                        {si ? 'ඉදිරිපස' : 'Front'}
                      </span>
                    </div>
                    <div className="relative rounded-xl overflow-hidden border border-[#24242A] bg-black aspect-square">
                      <img
                        src={currentScan.sidePortraitDataUrl}
                        alt="Side profile scan"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-[#34D399]">
                        {si ? 'පැත්ත' : 'Side'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-[#24242A] bg-black aspect-[4/3]">
                    <img
                      src={previewPhotoUrl}
                      alt="Face scan preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-[11px] text-[#8E8E98] mt-2 leading-relaxed">
                  {liveOverlay || currentScan.thumbnailDataUrl ? t.scan.meshCaption : t.scan.targetCaption}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FACE SHAPE & RECOMMENDED HAIRSTYLES */}
      {currentScan && hairGuide && (
        <div className="surface rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#24242A]">
            <div>
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#E5A95E]" />
                <h2 className="text-base font-semibold text-white">
                  {si ? 'මුහුණේ හැඩය සහ ගැලපෙන කොණ්ඩා විලාසිතා' : 'Face Shape & Recommended Hairstyles'}
                </h2>
              </div>
              <p className="text-xs text-[#8E8E98] mt-1">{hairGuide.summary}</p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-[#1D1D22] border border-[#2C2C34] text-xs font-semibold text-white">
              {hairGuide.label}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
            {hairGuide.styles.map((st, idx) => (
              <div key={idx} className="rounded-xl bg-[#111114] border border-[#222228] p-3.5">
                <div className="text-[11px] text-[#E5A95E] font-medium">
                  {si ? `විලාසිතාව #${idx + 1}` : `Style #${idx + 1}`}
                </div>
                <div className="text-sm font-semibold text-white mt-1">{st.name}</div>
                <p className="text-xs text-[#9898A3] mt-1 leading-relaxed">{st.why}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
            <div className="rounded-xl bg-[#1A1A1F] border border-[#26262E] p-3 text-xs text-[#D4D4D8]">
              <span className="font-semibold text-white">{si ? 'බාබර්ට කියන්න: ' : 'Barber script: '}</span>
              {hairGuide.barberTip}
            </div>
            <div className="rounded-xl bg-[#221416] border border-[#452126] p-3 text-xs text-[#FCA5A5]">
              <span className="font-semibold text-[#FECACA]">{si ? 'වළකින්න: ' : 'Avoid: '}</span>
              {hairGuide.avoid}
            </div>
          </div>
        </div>
      )}

      {/* Custom Routine Generated For This Face */}
      {currentScan && generatedPreview && (
        <div className="surface rounded-2xl p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#24242A]">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  {generatedPreview.planMeta.headline}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                    isActivePlan
                      ? 'bg-[#34D399]/15 text-[#34D399]'
                      : 'bg-[#1F1F24] text-[#9898A3]'
                  }`}
                >
                  {isActivePlan && <Check className="w-3 h-3" />}
                  {isActivePlan ? t.scan.routineActiveBadge : t.scan.routinePreviewBadge}
                </span>
              </div>
              <p className="text-xs text-[#8E8E98] mt-0.5">{t.scan.routineSub}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isActivePlan && (
                <button
                  onClick={() => onApplyRoutineForScan?.(currentScan)}
                  className="px-3.5 py-2 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2E2E36] text-white font-medium text-xs cursor-pointer transition"
                >
                  {t.scan.applyRoutineBtn}
                </button>
              )}
              <button
                onClick={onGoToRoutine}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] font-semibold text-xs cursor-pointer transition"
              >
                {t.scan.openRoutineBtn} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
            {generatedPreview.planMeta.topPriorities.map((p) => (
              <div key={p.key} className="rounded-xl bg-[#1A1A1F] border border-[#26262E] p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#E5A95E] font-medium">{t.scan.priorityTag(p.rank)}</span>
                  <span className="font-mono-num text-[#E4E4E7]">
                    {p.score.toFixed(1)} → <span className="text-[#34D399]">{p.target.toFixed(1)}</span>
                  </span>
                </div>
                <div className="text-sm font-semibold text-white mt-1.5">
                  {t.metrics[p.key]?.label || p.label}
                </div>
                <p className="text-xs text-[#9898A3] mt-1 leading-relaxed">{p.actionSummary}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-[#24242A]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
              <span className="font-medium text-[#D4D4D8]">{t.scan.topStepsHeading}</span>
              <span className="text-[#8E8E98]">
                {t.scan.strengthsLabel}{' '}
                <span className="text-[#E4E4E7]">
                  {generatedPreview.planMeta.strengths
                    .map((s) => `${t.metrics[s.key]?.label || s.label} (${s.score.toFixed(1)})`)
                    .join(' · ')}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {generatedPreview.routines
                .filter((r) => r.priority === 'critical' || r.priority === 'focus')
                .slice(0, 4)
                .map((step) => (
                  <div
                    key={step.id}
                    className="rounded-xl bg-[#111114] border border-[#222228] p-3 flex items-start gap-2.5"
                  >
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1C1C21] font-mono-num text-[11px] text-[#E4E4E7] shrink-0 mt-0.5">
                      <Clock className="w-3 h-3 text-[#8E8E98]" /> {step.time}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{step.title}</div>
                      {step.whyForThisFace && (
                        <div className="text-[11px] text-[#9898A3] mt-0.5 leading-snug">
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

      {/* Feature Breakdown */}
      {currentScan && (
        <div className="surface rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-3.5">{t.scan.breakdownTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {METRIC_KEYS.map((m) => {
              const now = currentScan.scores[m.key];
              const prev = previousScan?.scores?.[m.key];
              const pot = currentScan.potentialScores?.[m.key] ?? 8.5;
              const delta = prev != null ? +(now - prev).toFixed(1) : null;
              const meta = t.metrics[m.key] || m;
              return (
                <div
                  key={m.key}
                  className="rounded-xl bg-[#111114] border border-[#222228] p-3.5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">{meta.label}</div>
                      <div className="text-[11px] text-[#8E8E98] mt-0.5">{meta.focus}</div>
                    </div>
                    <div className="text-right font-mono-num shrink-0">
                      <div className="text-lg font-bold text-white">{now.toFixed(1)}</div>
                      {delta != null && (
                        <div
                          className={`text-[11px] font-medium ${
                            delta > 0 ? 'text-[#34D399]' : delta < 0 ? 'text-[#E5A95E]' : 'text-[#71717A]'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="relative h-1.5 rounded-full bg-[#24242A] overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#E5A95E]/30 rounded-full"
                        style={{ width: `${pot * 10}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-[#34D399] rounded-full transition-all duration-300"
                        style={{ width: `${now * 10}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-[#71717A] font-mono-num mt-1.5">
                      <span>{prev != null ? `${t.scan.lastWk} ${prev.toFixed(1)}` : t.scan.baseline}</span>
                      <span>{t.scan.target} {pot.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scan History */}
      {scans.length > 0 && (
        <div className="surface rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-3">
            {t.scan.historyTitle} ({scans.length})
          </h2>
          <div className="divide-y divide-[#222228]">
            {[...scans].reverse().map((s) => {
              const active = s.id === currentScan?.id;
              return (
                <div
                  key={s.id}
                  onClick={() => {
                    setSelectedId(s.id);
                    setLiveOverlay(null);
                  }}
                  className={`py-2.5 px-2 -mx-2 rounded-xl transition cursor-pointer flex items-center gap-3 ${
                    active ? 'bg-[#1D1D22]' : 'hover:bg-[#19191E]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#1F1F24] shrink-0 flex items-center justify-center border border-[#2B2B33]">
                    {s.portraitDataUrl || s.thumbnailDataUrl ? (
                      <img
                        src={s.portraitDataUrl || s.thumbnailDataUrl}
                        alt={s.label}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-4 h-4 text-[#71717A]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-white truncate">{s.label}</div>
                    <div className="text-[11px] text-[#8E8E98] font-mono-num">
                      {s.date} · <span className="text-[#34D399] font-semibold">{s.overall.toFixed(1)}/10</span>
                      {' · '}
                      <span>{getFaceArchetype(s.overall, lang).name}</span>
                    </div>
                  </div>
                  {scans.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteScan(s.id);
                      }}
                      title="Delete scan"
                      className="p-1.5 rounded-lg text-[#71717A] hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

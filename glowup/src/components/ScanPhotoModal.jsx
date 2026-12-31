import React, { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Lock, X, Check, Focus, User, ArrowRight } from 'lucide-react';
import { getT } from '../i18n/translations';

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function ScanPhotoModal({
  open,
  onClose,
  onSelectPhotos,
  onStartLiveCamera,
  lang = 'en',
}) {
  const [label, setLabel] = useState('');
  const [frontFile, setFrontFile] = useState(null);
  const [frontPreview, setFrontPreview] = useState(null);
  const [sideFile, setSideFile] = useState(null);
  const [sidePreview, setSidePreview] = useState(null);

  const frontCamRef = useRef(null);
  const frontGalRef = useRef(null);
  const sideCamRef = useRef(null);
  const sideGalRef = useRef(null);

  const t = getT(lang);
  const si = lang === 'si';
  const mobile = isMobileDevice();

  useEffect(() => {
    if (!open) {
      setFrontFile(null);
      setFrontPreview(null);
      setSideFile(null);
      setSidePreview(null);
      setLabel('');
    }
  }, [open]);

  if (!open) return null;

  const readPreview = (file, setFile, setPrev) => {
    if (!file) return;
    setFile(file);
    const reader = new FileReader();
    reader.onload = () => setPrev(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const handleFrontChange = (e) => {
    const file = e.target.files?.[0];
    if (file) readPreview(file, setFrontFile, setFrontPreview);
    e.target.value = '';
  };

  const handleSideChange = (e) => {
    const file = e.target.files?.[0];
    if (file) readPreview(file, setSideFile, setSidePreview);
    e.target.value = '';
  };

  const handleRunScan = () => {
    if (!frontFile) return;
    onSelectPhotos({
      frontFile,
      sideFile: sideFile || null,
      label: label.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#141417] border border-[#2A2A32] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white tracking-tight">
              {si ? 'ඉදිරිපස සහ පැති ඡායාරූප ස්කෑන් කරන්න' : 'Scan Front + Side Profile'}
            </h3>
            <p className="text-xs text-[#9898A3] mt-1 leading-relaxed">
              {si
                ? 'වඩාත් නිවැරදි හනු රේඛාව, නාසයේ හැඩය සහ ඉරියව් ලකුණු සඳහා ඉදිරිපස සහ පැති ඡායාරූප දෙකම එක් කරන්න.'
                : 'Add both a Front photo and a Side profile photo for accurate jawline, nose bridge, and posture ratings.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A32] text-[#A1A1AA] hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={frontCamRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFrontChange}
          className="hidden"
        />
        <input
          ref={frontGalRef}
          type="file"
          accept="image/*"
          onChange={handleFrontChange}
          className="hidden"
        />
        <input
          ref={sideCamRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleSideChange}
          className="hidden"
        />
        <input
          ref={sideGalRef}
          type="file"
          accept="image/*"
          onChange={handleSideChange}
          className="hidden"
        />

        {/* Two Photo Slots: 1. Front Photo + 2. Side Profile Photo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Slot 1: Front Photo */}
          <div
            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
              frontFile
                ? 'bg-[#13221C] border-[#2B5946]'
                : 'bg-[#111114] border-[#26262E]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">
                  {si ? '1. ඉදිරිපස ඡායාරූපය' : '1. Front photo'}
                </div>
                <div className="text-[11px] text-[#8E8E98]">
                  {si ? 'කෙළින් බලා (අනිවාර්යයි)' : 'Look straight (required)'}
                </div>
              </div>
              {frontFile && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#34D399]/20 text-[#34D399] text-[10px] font-semibold">
                  <Check className="w-3 h-3" /> {si ? 'හරි' : 'Ready'}
                </span>
              )}
            </div>

            {frontPreview ? (
              <div className="relative rounded-lg overflow-hidden aspect-[4/3] bg-black border border-[#2B5946]">
                <img src={frontPreview} alt="Front preview" className="w-full h-full object-cover" />
                <button
                  onClick={() => {
                    setFrontFile(null);
                    setFrontPreview(null);
                  }}
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/75 text-white hover:bg-black cursor-pointer"
                  aria-label="Remove front photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="rounded-lg aspect-[4/3] bg-[#18181D] border border-dashed border-[#2F2F38] flex flex-col items-center justify-center text-center p-2">
                <User className="w-6 h-6 text-[#63636E] mb-1" />
                <span className="text-[11px] text-[#8E8E98]">
                  {si ? 'මුහුණ කෙළින් බලා ගන්න' : 'Eyes, symmetry & face shape'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => (mobile ? frontCamRef.current?.click() : onStartLiveCamera(label.trim()))}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-[11px] font-semibold cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {si ? 'කැමරාව' : 'Camera'}
              </button>
              <button
                type="button"
                onClick={() => frontGalRef.current?.click()}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-white text-[11px] font-medium cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {si ? 'ගැලරිය' : 'Gallery'}
              </button>
            </div>
          </div>

          {/* Slot 2: Side Profile Photo */}
          <div
            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
              sideFile
                ? 'bg-[#13221C] border-[#2B5946]'
                : 'bg-[#111114] border-[#26262E]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">
                  {si ? '2. පැති ඡායාරූපය' : '2. Side profile'}
                </div>
                <div className="text-[11px] text-[#8E8E98]">
                  {si ? '90° පැත්තට හැරී (හනු & නාසය)' : 'Turn 90° side (jaw & posture)'}
                </div>
              </div>
              {sideFile && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#34D399]/20 text-[#34D399] text-[10px] font-semibold">
                  <Check className="w-3 h-3" /> {si ? 'හරි' : 'Ready'}
                </span>
              )}
            </div>

            {sidePreview ? (
              <div className="relative rounded-lg overflow-hidden aspect-[4/3] bg-black border border-[#2B5946]">
                <img src={sidePreview} alt="Side profile preview" className="w-full h-full object-cover" />
                <button
                  onClick={() => {
                    setSideFile(null);
                    setSidePreview(null);
                  }}
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/75 text-white hover:bg-black cursor-pointer"
                  aria-label="Remove side photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="rounded-lg aspect-[4/3] bg-[#18181D] border border-dashed border-[#2F2F38] flex flex-col items-center justify-center text-center p-2">
                <User className="w-6 h-6 text-[#63636E] mb-1 scale-x-75" />
                <span className="text-[11px] text-[#8E8E98]">
                  {si ? 'හනු දාරය, නාසය & බෙල්ලේ ඉරියව්ව' : 'Jawline edge, nose bridge & neck'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => sideCamRef.current?.click()}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-[11px] font-semibold cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {si ? 'කැමරාව' : 'Camera'}
              </button>
              <button
                type="button"
                onClick={() => sideGalRef.current?.click()}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-white text-[11px] font-medium cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {si ? 'ගැලරිය' : 'Gallery'}
              </button>
            </div>
          </div>
        </div>

        {/* Optional Label */}
        <div>
          <label className="block text-xs text-[#9898A3] font-medium mb-1">
            {t.modal.labelCaption}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t.modal.labelPlaceholder}
            className="w-full px-3 py-2 rounded-xl bg-[#0B0B0D] border border-[#27272F] text-xs text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#52525B]"
          />
        </div>

        {/* Primary Action Button */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={!frontFile}
            onClick={handleRunScan}
            className="w-full py-3 px-4 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] disabled:bg-[#26262E] disabled:text-[#71717A] text-[#0B0B0D] text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <span>
              {!frontFile
                ? si
                  ? 'මුලින්ම ඉදිරිපස ඡායාරූපය තෝරන්න'
                  : 'Add front photo to start scan'
                : sideFile
                ? si
                  ? 'ඉදිරිපස + පැති ස්කෑන් කරන්න'
                  : 'Analyze Front + Side Profile'
                : si
                ? 'ඉදිරිපස පමණක් ස්කෑන් කරන්න (පැති එකතු කළ හැක)'
                : 'Analyze Front Only (or add Side above)'}
            </span>
            {frontFile && <ArrowRight className="w-4 h-4" />}
          </button>

          {mobile && !frontFile && (
            <button
              type="button"
              onClick={() => onStartLiveCamera(label.trim())}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-transparent hover:bg-[#1D1D22] border border-[#27272F] text-xs font-medium text-[#A1A1AA] hover:text-white transition cursor-pointer"
            >
              <Focus className="w-3.5 h-3.5" />
              {t.modal.liveGuideBtn}
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#71717A]">
          <Lock className="w-3 h-3" />
          <span>{t.modal.privacyNote}</span>
        </div>
      </div>
    </div>
  );
}

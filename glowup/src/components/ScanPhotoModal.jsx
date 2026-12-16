import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, ScanFace, ShieldCheck, X, Focus } from 'lucide-react';

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function ScanPhotoModal({ open, onClose, onSelectFile, onStartLiveCamera }) {
  const [label, setLabel] = useState('');
  const nativeCameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  if (!open) return null;

  const mobile = isMobileDevice();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const chosenLabel = label.trim();
    setLabel('');
    e.target.value = '';
    onSelectFile(file, chosenLabel);
  };

  const handleTakePhotoClick = () => {
    if (mobile) {
      nativeCameraInputRef.current?.click();
    } else {
      const chosenLabel = label.trim();
      setLabel('');
      onStartLiveCamera(chosenLabel);
    }
  };

  const handleLiveOvalClick = () => {
    const chosenLabel = label.trim();
    setLabel('');
    onStartLiveCamera(chosenLabel);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#0D1119] border border-[#D6B26E]/35 p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-bold">
              <ScanFace className="w-3.5 h-3.5" />
              <span>Scan Face &amp; Build Routine</span>
            </div>
            <h3 className="text-lg font-bold text-white mt-0.5">
              Take a Photo or Choose One Now
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Face straight in even daylight. APEX scans 68 landmarks privately and builds a custom 7-day routine for that face.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 text-slate-300 cursor-pointer"
            aria-label="Close scan picker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Optional Scan Label */}
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
            Optional Label (e.g. Sunday Check-in / After Haircut)
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Leave blank for today’s date"
            className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#D6B26E]/60"
          />
        </div>

        {/* Hidden native file inputs triggered synchronously by tap */}
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Primary 2-Way Choice: Take Photo Now OR Choose Photo */}
        <div className="grid grid-cols-1 gap-2.5">
          <button
            onClick={handleTakePhotoClick}
            className="w-full flex items-center gap-3.5 p-4 rounded-xl bg-[#D6B26E] hover:bg-[#E2C285] text-[#090C11] text-left transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-[#090C11]/15 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-extrabold">Take a Photo Right Now</div>
              <div className="text-[11px] font-medium text-[#090C11]/80">
                {mobile
                  ? 'Opens your phone front camera immediately for a crisp daylight shot'
                  : 'Opens your webcam with a live face-framing guide'}
              </div>
            </div>
          </button>

          <button
            onClick={() => galleryInputRef.current?.click()}
            className="w-full flex items-center gap-3.5 p-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-white text-left transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-[#2EE6A6]/15 border border-[#2EE6A6]/30 flex items-center justify-center shrink-0 text-[#2EE6A6]">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold">Choose a Photo from Gallery</div>
              <div className="text-[11px] text-slate-400">
                Pick any front-facing selfie already saved on your device
              </div>
            </div>
          </button>

          {mobile && (
            <button
              onClick={handleLiveOvalClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-xs font-semibold text-slate-300 transition cursor-pointer"
            >
              <Focus className="w-3.5 h-3.5 text-[#2EE6A6]" />
              Or use In-App Live Camera with Face Oval Guide
            </button>
          )}
        </div>

        {/* Privacy note */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-300/90 pt-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% private — scanned locally on your device, never uploaded.</span>
        </div>
      </div>
    </div>
  );
}

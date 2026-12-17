import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Lock, X, Focus } from 'lucide-react';
import { getT } from '../i18n/translations';

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function ScanPhotoModal({
  open,
  onClose,
  onSelectFile,
  onStartLiveCamera,
  lang = 'en',
}) {
  const [label, setLabel] = useState('');
  const nativeCameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const t = getT(lang);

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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#141417] border border-[#2A2A32] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white tracking-tight">{t.modal.title}</h3>
            <p className="text-xs text-[#9898A3] mt-1 leading-relaxed">{t.modal.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A32] text-[#A1A1AA] hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs text-[#9898A3] font-medium mb-1.5">
            {t.modal.labelCaption}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t.modal.labelPlaceholder}
            className="w-full px-3 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#27272F] text-sm text-white placeholder:text-[#52525B] focus:outline-none focus:border-[#52525B]"
          />
        </div>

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

        <div className="space-y-2.5">
          <button
            onClick={handleTakePhotoClick}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-left transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t.modal.takePhotoTitle}</div>
              <div className="text-xs text-black/65">
                {mobile ? t.modal.takePhotoMobileDesc : t.modal.takePhotoDesktopDesc}
              </div>
            </div>
          </button>

          <button
            onClick={() => galleryInputRef.current?.click()}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#1D1D22] hover:bg-[#25252C] border border-[#2B2B33] text-white text-left transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-[#27272F] flex items-center justify-center shrink-0 text-[#E4E4E7]">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t.modal.choosePhotoTitle}</div>
              <div className="text-xs text-[#9898A3]">{t.modal.choosePhotoDesc}</div>
            </div>
          </button>

          {mobile && (
            <button
              onClick={handleLiveOvalClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-transparent hover:bg-[#1D1D22] border border-[#27272F] text-xs font-medium text-[#A1A1AA] hover:text-white transition cursor-pointer"
            >
              <Focus className="w-3.5 h-3.5" />
              {t.modal.liveGuideBtn}
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#71717A] pt-1">
          <Lock className="w-3 h-3" />
          <span>{t.modal.privacyNote}</span>
        </div>
      </div>
    </div>
  );
}

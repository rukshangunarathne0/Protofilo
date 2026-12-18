import React from 'react';
import { Download, Smartphone, Share2, MoreVertical, Check, X } from 'lucide-react';

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export default function InstallAppModal({
  open,
  onClose,
  canPrompt,
  isInstalled,
  onInstallNow,
  lang = 'en',
}) {
  if (!open) return null;
  const si = lang === 'si';
  const platform = detectPlatform();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-[#141417] border border-[#2A2A32] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/icon-192.png"
              alt="APEX App Icon"
              className="w-11 h-11 rounded-xl border border-[#2A2A32] shrink-0"
            />
            <div>
              <h3 className="text-base font-semibold text-white">
                {si ? 'APEX ඇප් එක දුරකථනයට ගන්න' : 'Download APEX as an App'}
              </h3>
              <p className="text-xs text-[#8E8E98] mt-0.5">
                {si
                  ? 'Full-screen ඇප් එකක් ලෙස Home Screen එකට එක් වේ — 100% නොමිලේ.'
                  : 'Installs full-screen on your Home Screen — works offline, no Play Store needed.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A32] text-[#A1A1AA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstalled ? (
          <div className="rounded-xl bg-[#13221C] border border-[#2B5946] p-3.5 flex items-center gap-2.5 text-xs text-[#6EE7B7]">
            <Check className="w-4 h-4 shrink-0" />
            <span>
              {si
                ? 'APEX දැනටමත් ඔබේ උපාංගයේ ඇප් එකක් ලෙස ස්ථාපනය කර ඇත.'
                : 'APEX is already installed on this device.'}
            </span>
          </div>
        ) : canPrompt ? (
          <button
            onClick={onInstallNow}
            className="w-full py-3 px-4 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            {si ? 'දැන් Install කරන්න' : 'Install APEX Now'}
          </button>
        ) : (
          <div className="rounded-xl bg-[#111114] border border-[#222228] p-4 space-y-3 text-xs text-[#D4D4D8]">
            {platform === 'ios' ? (
              <>
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                  {si ? 'iPhone (Safari) සඳහා පියවර:' : 'On iPhone / iPad (Safari):'}
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[#A1A1AA]">
                  <li>
                    {si
                      ? 'පහළ ඇති Share (⬆) බොත්තම තට්ටු කරන්න.'
                      : 'Tap the Share icon at the bottom of Safari.'}
                  </li>
                  <li>
                    {si
                      ? '“Add to Home Screen” තෝරා “Add” තට්ටු කරන්න.'
                      : 'Scroll down, tap “Add to Home Screen”, then tap “Add”.'}
                  </li>
                </ol>
              </>
            ) : platform === 'android' ? (
              <>
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <MoreVertical className="w-3.5 h-3.5 text-[#34D399]" />
                  {si ? 'Android (Chrome) සඳහා පියවර:' : 'On Android (Chrome):'}
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[#A1A1AA]">
                  <li>
                    {si
                      ? 'Chrome ඉහළ දකුණු කෙළවරේ තිත් 3 (⋮) බොත්තම තට්ටු කරන්න.'
                      : 'Tap the 3-dot menu (⋮) in the top-right corner of Chrome.'}
                  </li>
                  <li>
                    {si
                      ? '“Install app” හෝ “Add to Home screen” තෝරා “Install” තට්ටු කරන්න.'
                      : 'Tap “Install app” (or “Add to Home screen”) → “Install”.'}
                  </li>
                </ol>
              </>
            ) : (
              <>
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#34D399]" />
                  {si ? 'Desktop (Chrome / Edge) සඳහා:' : 'On Desktop (Chrome / Edge):'}
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[#A1A1AA]">
                  <li>
                    {si
                      ? 'Address bar එකේ දකුණු පස ඇති Install (⊕) අයිකනය තට්ටු කරන්න.'
                      : 'Click the Install icon in the right side of the browser address bar.'}
                  </li>
                  <li>
                    {si
                      ? 'නැතහොත් Chrome මෙනුවෙන් “Save and share → Install page as app” තෝරන්න.'
                      : 'Or open the browser menu (⋮) → “Cast, save, and share” → “Install page as app”.'}
                  </li>
                </ol>
              </>
            )}
          </div>
        )}

        <div className="text-[11px] text-[#71717A] text-center">
          {si
            ? 'ඔබේ සියලුම ස්කෑන්, ව්‍යායාම සහ දිනචර්යා දත්ත ඔබේම දුරකථනයේ සුරැකී පවතී.'
            : 'All your scans, workouts, and routines stay privately saved on your device.'}
        </div>
      </div>
    </div>
  );
}

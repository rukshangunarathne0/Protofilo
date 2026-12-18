import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, X, Check } from 'lucide-react';
import { BODY_PARTS, analyzeBodyPhoto, generateCustomWorkoutPlan } from '../utils/bodyAnalyzer';

function isMobile() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function BodySetupModal({ open, onClose, onComplete, lang = 'en' }) {
  const si = lang === 'si';
  const [step, setStep] = useState(1); // 1 = optional body photo, 2 = quick assessment questions
  const [photoResult, setPhotoResult] = useState(null);
  const [style, setStyle] = useState('hybrid');
  const [goal, setGoal] = useState('muscle');
  const [pushups, setPushups] = useState('6-15');
  const [pullups, setPullups] = useState('1-3');
  const [squats, setSquats] = useState('15-30');
  const [daysPerWeek, setDaysPerWeek] = useState(4);
  const [weakPoints, setWeakPoints] = useState([]);

  const camRef = useRef(null);
  const galRef = useRef(null);

  if (!open) return null;

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const res = analyzeBodyPhoto(img);
        setPhotoResult(res);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleWeak = (key) => {
    setWeakPoints((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : prev.length < 3 ? [...prev, key] : prev
    );
  };

  const handleFinish = () => {
    const out = generateCustomWorkoutPlan(
      { style, goal, pushups, pullups, squats, daysPerWeek, weakPoints },
      photoResult,
      lang
    );
    onComplete(out);
    setStep(1);
    setPhotoResult(null);
  };

  const chipCls = (active) =>
    `px-3 py-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
      active
        ? 'bg-[#FAFAFA] text-[#0B0B0D] border-[#FAFAFA] font-semibold'
        : 'bg-[#1B1B20] text-[#D4D4D8] border-[#2A2A32] hover:bg-[#23232A]'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#141417] border border-[#2A2A32] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              {si
                ? 'ශරීර පරීක්ෂාව සහ ව්‍යායාම සැලසුම'
                : 'Body Scan & Custom Workout Builder'}
            </h3>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              {step === 1
                ? si
                  ? 'පියවර 1/2: ශරීර ඡායාරූපයක් ස්කෑන් කරන්න (අවශ්‍ය නම් skip කරන්න).'
                  : 'Step 1 of 2: Optional front body photo scan (private, stays on device).'
                : si
                ? 'පියවර 2/2: ප්‍රශ්න කිහිපයකට පිළිතුරු දී ඔබට හොඳම Gym / Calisthenics සැලසුම සාදන්න.'
                : 'Step 2 of 2: Answer 5 quick questions for your custom Gym / Calisthenics plan.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A32] text-[#A1A1AA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <input
              ref={camRef}
              type="file"
              accept="image/*"
              capture={isMobile() ? 'environment' : undefined}
              onChange={handlePhoto}
              className="hidden"
            />
            <input
              ref={galRef}
              type="file"
              accept="image/*"
              onChange={handlePhoto}
              className="hidden"
            />

            {photoResult ? (
              <div className="rounded-xl bg-[#111114] border border-[#2A2A32] p-3.5 flex items-center gap-3.5">
                <img
                  src={photoResult.thumbnailDataUrl}
                  alt="Body scan preview"
                  className="w-16 h-20 rounded-lg object-cover border border-[#2B2B33]"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#34D399] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    {si ? 'ශරීර ඡායාරූපය පරීක්ෂා කළා' : 'Body photo analyzed locally'}
                  </div>
                  <div className="text-xs text-[#9898A3] mt-1 font-mono-num">
                    V-Taper ratio: {photoResult.vTaperRatio}
                  </div>
                  <button
                    onClick={() => setPhotoResult(null)}
                    className="text-[11px] text-[#71717A] hover:text-white mt-1.5 cursor-pointer"
                  >
                    {si ? 'වෙනත් ඡායාරූපයක්' : 'Change photo'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() => camRef.current?.click()}
                  className="flex items-center justify-center gap-2 p-4 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {si ? 'ශරීර ඡායාරූපයක් ගන්න' : 'Take body photo'}
                </button>
                <button
                  onClick={() => galRef.current?.click()}
                  className="flex items-center justify-center gap-2 p-4 rounded-xl bg-[#1D1D22] hover:bg-[#26262E] border border-[#2C2C34] text-white text-xs font-medium cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  {si ? 'ගැලරියෙන් තෝරන්න' : 'Choose from gallery'}
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setStep(2)}
                className="text-xs text-[#8E8E98] hover:text-white cursor-pointer"
              >
                {si ? 'ඡායාරූපය මඟ හැර ඉදිරියට →' : 'Skip photo & answer questions →'}
              </button>
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-xl bg-[#FAFAFA] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
              >
                {si ? 'ඊළඟ පියවර' : 'Continue'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Training Style */}
            <div>
              <div className="text-xs font-medium text-[#D4D4D8] mb-2">
                {si ? '1. පුහුණු ක්‍රමය' : '1. Training style'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'gym', label: 'Gym' },
                  { id: 'calisthenics', label: 'Calisthenics' },
                  { id: 'hybrid', label: si ? 'දෙකම (Hybrid)' : 'Both (Hybrid)' },
                ].map((opt) => (
                  <button key={opt.id} onClick={() => setStyle(opt.id)} className={chipCls(style === opt.id)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Goal */}
            <div>
              <div className="text-xs font-medium text-[#D4D4D8] mb-2">
                {si ? '2. ප්‍රධාන ඉලක්කය' : '2. Primary goal'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'muscle', label: si ? 'මාංශ පේශි වර්ධනය' : 'Build lean muscle' },
                  { id: 'fatloss', label: si ? 'මේදය අඩු කිරීම' : 'Cut fat & tone' },
                  { id: 'strength', label: si ? 'ශක්තිය & Skills' : 'Strength & Skills' },
                  { id: 'athletic', label: si ? 'සමබර ඇඟක්' : 'Athletic all-round' },
                ].map((opt) => (
                  <button key={opt.id} onClick={() => setGoal(opt.id)} className={chipCls(goal === opt.id)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Benchmarks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="text-xs font-medium text-[#D4D4D8] mb-1.5">
                  {si ? '3. Max Push-ups' : '3. Max push-ups'}
                </div>
                <select
                  value={pushups}
                  onChange={(e) => setPushups(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
                >
                  <option value="0-5">0 – 5</option>
                  <option value="6-15">6 – 15</option>
                  <option value="16-30">16 – 30</option>
                  <option value="30+">30+</option>
                </select>
              </div>
              <div>
                <div className="text-xs font-medium text-[#D4D4D8] mb-1.5">
                  {si ? '4. Max Pull-ups' : '4. Max pull-ups'}
                </div>
                <select
                  value={pullups}
                  onChange={(e) => setPullups(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
                >
                  <option value="0">0</option>
                  <option value="1-3">1 – 3</option>
                  <option value="4-8">4 – 8</option>
                  <option value="9+">9+</option>
                </select>
              </div>
              <div>
                <div className="text-xs font-medium text-[#D4D4D8] mb-1.5">
                  {si ? '5. සතියට දින' : '5. Days / week'}
                </div>
                <select
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#2A2A32] text-xs text-white"
                >
                  <option value={3}>3 {si ? 'දින' : 'days'}</option>
                  <option value={4}>4 {si ? 'දින' : 'days'}</option>
                  <option value={5}>5 {si ? 'දින' : 'days'}</option>
                </select>
              </div>
            </div>

            {/* Weak points */}
            <div>
              <div className="text-xs font-medium text-[#D4D4D8] mb-1.5">
                {si ? 'විශේෂයෙන් දියුණු කළ යුතු අංශ (උපරිම 3)' : 'Focus weak areas (optional, up to 3)'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BODY_PARTS.map((bp) => (
                  <button
                    key={bp.key}
                    type="button"
                    onClick={() => toggleWeak(bp.key)}
                    className={chipCls(weakPoints.includes(bp.key))}
                  >
                    {si ? bp.labelSi : bp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#24242A]">
              <button
                onClick={() => setStep(1)}
                className="text-xs text-[#8E8E98] hover:text-white cursor-pointer"
              >
                ← {si ? 'ආපසු' : 'Back'}
              </button>
              <button
                onClick={handleFinish}
                className="px-5 py-2.5 rounded-xl bg-[#FAFAFA] hover:bg-[#E4E4E7] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
              >
                {si ? 'සැලසුම සහ ශරීර ලකුණු සාදන්න' : 'Build My Plan & Rate Body'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

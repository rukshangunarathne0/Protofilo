import { DAYS_OF_WEEK, METRIC_KEYS } from '../data/rukshanProfile.js';
import { getT } from '../i18n/translations.js';

const ALL_DAYS = [...DAYS_OF_WEEK];
const WORK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const GYM_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function getPriorityTier(rankIndex) {
  if (rankIndex <= 1) return 'critical';
  if (rankIndex === 2) return 'focus';
  return 'maintain';
}

function getActionSummary(key, raw = {}, lang = 'en') {
  const si = lang === 'si';
  switch (key) {
    case 'eyes':
      if (si) {
        return raw.restPercent != null && raw.restPercent < 82
          ? `ඇස් විවේකය ${raw.restPercent}% — පැය 7.5 නින්ද, සීතල වතුර 15s×3 සහ ඇහිබැම මැද පිරිසිදු කිරීම.`
          : 'උදේ සීතල වතුර, සියුම් ඇස් යට සත්කාරය සහ නියමිත වෙලාවට නින්ද.';
      }
      return raw.restPercent != null && raw.restPercent < 82
        ? `Under-eye rest at ${raw.restPercent}% — lock 7.5h sleep, 15s×3 cold splash & brow center cleanup.`
        : 'Morning cold splash, light under-eye hydration & consistent bedtime.';
    case 'jawline':
      if (si) {
        return raw.jawSharpness === 'soft'
          ? 'හනු දාරය මෘදුයි — සීනි අඩු කර වතුර 3.0L බොන්න, බෙල්ලේ රැවුල පිරිසිදු කර කෙළින් ඉන්න.'
          : '3–4mm පිළිවෙල රැවුල, වතුර 3.0L සහ උරහිස් ව්‍යායාම මගින් හනු හැඩය රැක ගන්න.';
      }
      return raw.jawSharpness === 'soft'
        ? 'Soft jaw edge — cut sugar bloat, drink 3.0L water, clean neckline & hold tall posture.'
        : 'Maintain sharp jaw framing with a neat 3–4mm goatee, 3.0L water & shoulder training.';
    case 'hair':
      if (si) {
        return raw.sideHairBulk === 'wide'
          ? 'දෙපැත්ත පිම්බී ඇත — mid-low taper කැපුම + තෙත කොණ්ඩය scrunch (වියළිව පීරන්න එපා).'
          : 'සතියට 2× සෝදා තෙත කොණ්ඩයට ක්‍රීම් ගා scrunch කරන්න.';
      }
      return raw.sideHairBulk === 'wide'
        ? 'Wide sides detected — clean mid-low taper cut + wet curl scrunch (no dry combing).'
        : 'Wash 2×/wk, apply cream wet, scrunch upward & avoid dry brushing.';
    case 'cheeks':
      if (si) {
        return raw.oilLevel === 'high'
          ? 'මුහුණේ තෙල් දිලිසීම වැඩියි — උදේ/රෑ gel wash, දවල් tissue press, සීනි ≤3 සහ පිරිසිදු කොට්ට උරය.'
          : 'මෘදු gel cleanser, oil-free moisturiser, matte SPF සහ සතිපතා කොට්ට උරය සේදීම.';
      }
      return raw.oilLevel === 'high'
        ? 'High surface shine — AM/PM gel wash, midday tissue blot, ≤3 sugar spoons & fresh pillowcase.'
        : 'Gentle gel wash, oil-free moisturiser, matte SPF & weekly pillowcase wash.';
    case 'nose':
      if (si) {
        return raw.noseGlare === 'shiny'
          ? 'නාසය අවට තෙල් දිලිසීම ඇත — සියුම්ව පිරිසිදු කර දවල් වියළි tissue එකකින් තද කරන්න.'
          : 'T-zone තෙල් පාලනය කර මිරිකීමෙන් වළකින්න.';
      }
      return raw.noseGlare === 'shiny'
        ? 'T-zone glare detected — gentle nose-crease wash, midday dry tissue blot & no squeezing.'
        : 'Keep T-zone matte and pores clean without harsh squeezing.';
    case 'lips':
      if (si) {
        return raw.lipHydration === 'dry'
          ? 'තොල් වියළි බවක් පෙනේ — රෑට Vaseline, වතුර 3.0L, දුම්පානය නැවැත්වීම සහ දත් ප්ලේට් පිරිසිදු කිරීම.'
          : 'රාත්‍රී Vaseline, ආහාර පසු වතුරෙන් සේදීම සහ පිළිවෙල උඩු රැවුල.';
      }
      return raw.lipHydration === 'dry'
        ? 'Dry lips detected — thick nightly Vaseline, 3.0L water, zero smoking & plate-safe brushing.'
        : 'Nightly Vaseline barrier, post-meal rinse & clean upper-lip line.';
    case 'symmetry':
      if (si) {
        return raw.symmetryPct != null && raw.symmetryPct < 88
          ? `සමමිතිය ${raw.symmetryPct}% — පිටුපසට හැරී නිදා ගැනීම, දෙපැත්තෙන්ම සමව සැපීම සහ බිත්ති ඉරියව්ව.`
          : 'බෙල්ල කෙළින් තබා ගැනීම සහ දෙපැත්තෙන්ම සමව ආහාර සැපීම.';
      }
      return raw.symmetryPct != null && raw.symmetryPct < 88
        ? `Mirror balance at ${raw.symmetryPct}% — sleep on your back, chew evenly & hold wall posture.`
        : 'Maintain balance with tall neck posture, even chewing & eye-level lighting.';
    default:
      return si ? 'දිනපතා පිළිවෙලට කරගෙන යන්න.' : 'Consistent daily execution.';
  }
}

export function generateRoutineForScan(scan, existingRoutines = [], lang = 'en') {
  const si = lang === 'si';
  const t = getT(lang);
  const scores = scan?.scores || {};
  const raw = scan?.metricsRaw || {};

  const ranked = METRIC_KEYS.map((m) => ({
    key: m.key,
    label: t.metrics[m.key]?.label || m.label,
    short: t.metrics[m.key]?.short || m.short,
    score: typeof scores[m.key] === 'number' ? scores[m.key] : 7.0,
    target: scan?.potentialScores?.[m.key] ?? 8.5,
  })).sort((a, b) => a.score - b.score);

  const rankByKey = Object.fromEntries(ranked.map((item, idx) => [item.key, idx]));
  const tierOf = (key) => getPriorityTier(rankByKey[key] ?? 5);

  const topPriorities = ranked.slice(0, 3).map((item, idx) => ({
    ...item,
    rank: idx + 1,
    priority: getPriorityTier(idx),
    actionSummary: getActionSummary(item.key, raw, lang),
  }));

  const strengths = ranked.slice(-2).reverse();
  const routines = [];

  const eyesScore = scores.eyes ?? 7.0;
  const jawScore = scores.jawline ?? 7.0;
  const cheeksScore = scores.cheeks ?? 7.0;
  const noseScore = scores.nose ?? 7.0;
  const hairScore = scores.hair ?? 7.0;
  const symScore = scores.symmetry ?? 7.4;
  const lipsScore = scores.lips ?? 7.0;

  const eyesCritical = tierOf('eyes') === 'critical' || (raw.restPercent != null && raw.restPercent < 82);
  const jawCritical = tierOf('jawline') === 'critical' || jawScore < 7.0;
  const skinPriority = tierOf('cheeks') === 'critical' || tierOf('nose') === 'critical' || raw.oilLevel === 'high';
  const hairCritical = tierOf('hair') === 'critical' || hairScore < 6.7 || raw.sideHairBulk === 'wide';
  const symPriority = tierOf('symmetry') === 'critical' || (raw.symmetryPct != null && raw.symmetryPct < 88);
  const nosePriority = tierOf('nose') === 'critical' || raw.noseGlare === 'shiny';
  const lipsPriority = tierOf('lips') === 'critical' || raw.lipHydration === 'dry';

  // 1. 06:05 AM — Wake-up + 20-min wash FIRST + 30s ice water dunk
  routines.push({
    id: 'scan-am-wake-debloat',
    time: '06:05',
    period: 'AM',
    days: ALL_DAYS,
    title: eyesCritical
      ? si
        ? 'විනාඩි 20 මුලින්ම සේදීම + තත්පර 30 අයිස් වතුර + වතුර 500ml (දුරකථනය පසුව)'
        : '20-Min Wash FIRST + 30s Ice Water Dunk + 500ml Water (No Phone Yet)'
      : jawCritical
      ? si
        ? 'විනාඩි 20 මුලින්ම සේදීම + තත්පර 30 අයිස් වතුර + හනු ඉදිමුම අඩු කිරීම'
        : '20-Min Wash FIRST + 30s Ice Water Dunk + Jaw Debloat Flush'
      : si
      ? 'විනාඩි 20 මුලින්ම සේදීම + තත්පර 30 අයිස් වතුර (දුරකථනය පසුව)'
      : '20-Min Wash FIRST + 30s Ice Water Dunk (Phone After Dressed)',
    detail: eyesCritical
      ? si
        ? 'උදේ 6:00 ට නැගිට වතුර 500ml බී දුරකථනය අතට නොගෙන 6:05–6:25 සම්පූර්ණ විනාඩි 20ක් මුලින්ම සේදී තත්පර 30 අයිස් වතුර මුහුණට සහ ඇස්වලට දමන්න.'
        : 'Wake at 6:00, drink 500ml water, skip phone, and take your full 6:05–6:25 wash FIRST + finish with 30s ice-cold water face dunk for eyes & cheeks.'
      : jawCritical
      ? si
        ? 'උදේ 6:00 ට නැගිට වතුර 600ml බී 6:05–6:25 මුලින්ම සේදී තත්පර 30 අයිස් වතුර හනු රේඛාව සහ මුහුණට දමන්න.'
        : 'Wake at 6:00, flush overnight bloat with 600ml water, and finish your 6:05–6:25 wash FIRST with a 30s ice-cold water dunk.'
      : si
        ? 'උදේ 6:00 ට නැගිට වතුර 500ml බී 6:05–6:25 මුලින්ම සේදී තත්පර 30 අයිස් වතුර දමන්න — ඇඳුම් ඇඳගත් පසු 6:35 ට කෝපි සහ phone.'
        : 'Wake at 6:00, drink 500ml water, wash FIRST (6:05–6:25) + 30s ice water dunk — enjoy coffee & phone at 6:35 already dressed.',
    category: eyesCritical ? (si ? 'ඇස්' : 'Eyes') : jawCritical ? (si ? 'හනු රේඛාව' : 'Jawline') : si ? 'උදෑසන' : 'Morning',
    targetMetric: eyesScore <= jawScore ? 'eyes' : 'jawline',
    priority: eyesScore <= jawScore ? tierOf('eyes') : tierOf('jawline'),
    whyForThisFace: eyesCritical
      ? si
        ? `ඇස් ලකුණු ${eyesScore.toFixed(1)}/10${raw.restPercent ? ` (විවේකය ${raw.restPercent}%)` : ''} — උදේ ඇස් ඉදිමුම සහ අඳුරු ගතිය අඩු කරයි.`
        : `Eyes scored ${eyesScore.toFixed(1)}/10${raw.restPercent ? ` (${raw.restPercent}% rest)` : ''} — faster morning depuff.`
      : jawCritical
      ? si
        ? `හනු රේඛාව ${jawScore.toFixed(1)}/10 — උදේ වතුරෙන් මුහුණේ ජල බර අඩු වේ.`
        : `Jawline scored ${jawScore.toFixed(1)}/10 — early water flush pulls bloat off the lower face.`
      : si
      ? `ඇස් (${eyesScore.toFixed(1)}) සහ හනු රේඛාව (${jawScore.toFixed(1)}) හොඳ මට්ටමේ පවත්වා ගනී.`
      : `Maintains strong Eyes (${eyesScore.toFixed(1)}) & Jaw (${jawScore.toFixed(1)}).`,
    notifyEnabled: true,
  });

  // 2. 06:28 AM — Skin & Teeth
  routines.push({
    id: 'scan-am-skin-cleanse',
    time: '06:28',
    period: 'AM',
    days: ALL_DAYS,
    title:
      raw.oilLevel === 'high' || cheeksScore < 6.6
        ? si
          ? 'තත්පර 60 Gel Cleanse (නාසය/කම්මුල්) + Oil-Free Moisturiser + දත් මැදීම'
          : '60s Gel Cleanse (T-Zone Focus) + Oil-Free Moisturiser + Brush'
        : si
        ? 'Gel Cleanser + සැහැල්ලු Moisturiser + දත් ප්ලේට් මැදීම (විනාඩි 2)'
        : 'Gentle Gel Cleanser + Light Moisturiser + 2-Min Brush',
    detail:
      raw.oilLevel === 'high' || raw.noseGlare === 'shiny'
        ? si
          ? 'තෙල් සහිත නාසය සහ කම්මුල් වටා තත්පර 60ක් මෘදු gel cleanser ගා සෝදා oil-free moisturiser (+ SPF) ගාන්න. දත් ප්ලේට් වටා සියුම්ව මදින්න.'
          : 'Wash oily nose creases and cheeks for 60s with gentle gel cleanser, pat dry, apply oil-free moisturiser + matte SPF. Brush carefully around dental plate.'
        : si
        ? 'මෘදු gel wash + සැහැල්ලු moisturiser ගා දත් ප්ලේට් දාර වටා විනාඩි 2ක් හොඳින් මදින්න.'
        : 'Quick gentle gel wash + light moisturiser (+ SPF outdoors) and careful 2-min brushing along dental plate edges.',
    category: si ? 'සම සහ දත්' : 'Skin & Teeth',
    targetMetric: cheeksScore <= noseScore ? 'cheeks' : 'nose',
    priority: cheeksScore <= noseScore ? tierOf('cheeks') : tierOf('nose'),
    whyForThisFace:
      raw.oilLevel === 'high'
        ? si
          ? `සම ${cheeksScore.toFixed(1)}/10 (තෙල් දිලිසීම වැඩියි) — සම වියළන්නේ නැතිව තෙල් පාලනය කරයි.`
          : `Skin ${cheeksScore.toFixed(1)}/10 with high shine — 60s gel wash controls grease cleanly.`
        : raw.noseGlare === 'shiny'
        ? si
          ? `නාසයේ තෙල් දිලිසීම හඳුනාගත්තා (${noseScore.toFixed(1)}/10) — T-zone පිරිසිදුව තබයි.`
          : `Nose T-zone shine detected (${noseScore.toFixed(1)}/10) — targeted matte cleanse.`
        : si
        ? `සම (${cheeksScore.toFixed(1)}/10) පිරිසිදුව හා සුමුදුව තබා ගනී.`
        : `Keeps skin balanced (${cheeksScore.toFixed(1)}/10) and smile clean.`,
    notifyEnabled: true,
  });

  // 3. 06:38 AM — Hair
  routines.push({
    id: 'scan-am-hair',
    time: '06:38',
    period: 'AM',
    days: ALL_DAYS,
    title: hairCritical
      ? si
        ? 'තෙත කොණ්ඩය Scrunch + දෙපැත්ත සමතලා කිරීම (වියළිව පීරන්න එපා)'
        : 'Wet Curl Scrunch + Flatten Sides (Zero Dry Combing)'
      : si
      ? 'තෙත අතින් කැරලි සකස් කිරීම (වියළෙනකල් අතගාන්න එපා)'
      : 'Quick Wet-Hand Curl Scrunch',
    detail:
      raw.sideHairBulk === 'wide'
        ? si
          ? 'කොණ්ඩය තෙමා ක්‍රීම් ස්වල්පයක් ගා උඩ කැරලි උඩට scrunch කර කන් පිටුපස දෙපැත්ත පහළට සමතලා කරන්න. වියළෙනකල් අතගාන්න එපා.'
          : 'Dampen hair, apply pea-size cream, scrunch top curls upward while smoothing sides flat behind ears. Hands off until dry — taper sides on your next cut.'
        : si
        ? 'තෙත අතින් කැරලි උඩට scrunch කර ස්වාභාවිකව වියළෙන්න දෙන්න. වියළි කොණ්ඩය පනාවෙන් පීරන්න එපා.'
        : 'Dampen hands, work a tiny dab of cream through ends, scrunch upward and let air-dry untouched.',
    category: si ? 'කොණ්ඩය' : 'Hair',
    targetMetric: 'hair',
    priority: tierOf('hair'),
    whyForThisFace:
      raw.sideHairBulk === 'wide'
        ? si
          ? `කොණ්ඩය ${hairScore.toFixed(1)}/10 (දෙපැත්ත පළල්) — දෙපැත්ත සමතලා කර උඩ හැඩය තැබීමෙන් මුහුණට ලොකු වෙනසක් එයි.`
          : `Hair ${hairScore.toFixed(1)}/10 with wide sides — flattening sides and lifting top improves framing right away.`
        : hairCritical
        ? si
          ? `කොණ්ඩය ඉක්මනින් දියුණු කළ හැක (${hairScore.toFixed(1)} → ${(scan?.potentialScores?.hair ?? 8.8).toFixed(1)}).`
          : `High-leverage hair gain (${hairScore.toFixed(1)} → ${(scan?.potentialScores?.hair ?? 8.8).toFixed(1)}).`
        : si
        ? `කොණ්ඩය දැනටමත් හොඳයි (${hairScore.toFixed(1)}/10) — සරලව පවත්වා ගන්න.`
        : `Hair is already strong (${hairScore.toFixed(1)}/10) — quick maintenance.`,
    notifyEnabled: true,
  });

  // 4. 06:46 AM — Posture & Outfit
  routines.push({
    id: 'scan-am-posture-frame',
    time: '06:46',
    period: 'AM',
    days: WORK_DAYS,
    title: symPriority
      ? si
        ? 'විනාඩි 2 බිත්ති ඉරියව්ව + බෙල්ල කෙළින් කිරීම + පිළිවෙල ඇඳුම'
        : '2-Min Wall Posture + Neck Alignment + Fitted Outfit'
      : jawCritical
      ? si
        ? 'තත්පර 90 බිත්ති ඉරියව්ව + නිකට සැකසීම + පිළිවෙල ඇඳුම'
        : '90s Wall Posture + Chin Tuck + Fitted Outfit'
      : si
      ? 'විනාඩි 1 බිත්ති ඉරියව්ව + පිළිවෙල ඇඳුම, ඔරලෝසුව සහ මාලය'
      : '1-Min Wall Posture + Tucked Shirt, Watch & Chain',
    detail: symPriority
      ? si
        ? 'විලුඹ, උරහිස් සහ හිස පිටුපස බිත්තියට තබා විනාඩි 2ක් කෙළින් ඉන්න. උරහිස් දෙකම සම මට්ටමේ තබා නාසයෙන් හුස්ම ගන්න.'
        : 'Heels, hips, shoulders and back of head against wall for 2 min. Level shoulders and ears, rest tongue gently on palate, breathe through nose.'
      : si
      ? 'බිත්තියට හේත්තු වී කෙළින් සිටීමෙන් නිකට යට සම තද වේ. කමිසය පිළිවෙලට ඇඳ වෙලාවට පිටත් වන්න.'
      : '60–90s wall posture + gentle chin tuck tightens under-chin immediately. Clean tucked polo/shirt + watch → leave on time.',
    category: si ? 'ඉරියව්ව' : 'Posture',
    targetMetric: symScore < jawScore ? 'symmetry' : 'jawline',
    priority: symScore < jawScore ? tierOf('symmetry') : tierOf('jawline'),
    whyForThisFace: symPriority
      ? si
        ? `සමමිතිය ${symScore.toFixed(1)}/10 (${raw.symmetryPct ?? 85}%) — බෙල්ල කෙළින් තැබීමෙන් මුහුණේ සමබරතාව වැඩි වේ.`
        : `Symmetry at ${symScore.toFixed(1)}/10 (${raw.symmetryPct ?? 85}%) — leveling neck posture sharpens balance.`
      : si
      ? `හනු රේඛාව ${jawScore.toFixed(1)}/10 — කෙළින් ඉරියව්වෙන් හනුව පැහැදිලිව පෙනේ.`
      : `Jawline at ${jawScore.toFixed(1)}/10 — upright neck posture sharpens the jaw edge.`,
    notifyEnabled: true,
  });

  // 5. 10:30 AM — Hydration & Sugar cap
  routines.push({
    id: 'scan-day-hydrate-sugar',
    time: '10:30',
    period: 'Day',
    days: ALL_DAYS,
    title:
      jawCritical || skinPriority
        ? si
          ? 'වතුර 1.3L සම්පූර්ණ කරන්න + සීනි සීමාව (තේ එකට හැන්ද ≤1)'
          : 'Hit 1.3L Water + Strict Sugar Cap (≤1 Spoon Tea)'
        : si
        ? 'වතුර 1.2L පරීක්ෂාව + අඩු සීනි තේ පුරුද්ද'
        : 'Hydration Check (1.2L) + Low-Sugar Tea',
    detail:
      jawCritical || skinPriority
        ? si
          ? 'සීනි වැඩි වූ විට මුහුණ ඉදිමී තෙල් වැඩි වේ. වතුර බෝතලය ළඟ තබාගෙන කාර්යාල තේ එකට සීනි හැන්දක් පමණක් දමා පසු වතුරෙන් කට සෝදන්න.'
          : 'Excess sugar drives cheek bloat and T-zone shine. Keep water on your desk, cap office tea at 1 spoon sugar, and rinse with water after.'
        : si
        ? 'නිරන්තර වතුර බීමෙන් සම සහ තොල් නැවුම්ව තබා ගනී. තේ පසු වතුරෙන් කට සෝදන්න.'
        : 'Steady water keeps cheeks lean and lips hydrated. Max 1 spoon sugar in tea + water rinse.',
    category: si ? 'වතුර සහ සීනි' : 'Fuel',
    targetMetric: jawScore <= cheeksScore ? 'jawline' : 'cheeks',
    priority: jawCritical || skinPriority ? 'focus' : 'maintain',
    whyForThisFace:
      jawCritical || skinPriority
        ? si
          ? `හනුව (${jawScore.toFixed(1)}) සහ සම (${cheeksScore.toFixed(1)}) සඳහා සීනි ඉදිමුම හා තෙල් අඩු කරයි.`
          : `Supports Jaw (${jawScore.toFixed(1)}) & Skin (${cheeksScore.toFixed(1)}) by blocking sugar bloat.`
        : si
        ? 'සම පැහැදිලිව සහ තොල් තෙතමනයෙන් තබා ගනී.'
        : 'Protects skin clarity, jaw leanness and lip hydration.',
    notifyEnabled: true,
  });

  // 6. 13:00 PM — Protein Lunch + Midday blot
  routines.push({
    id: 'scan-day-lunch-blot',
    time: '13:00',
    period: 'Day',
    days: WORK_DAYS,
    title:
      skinPriority || nosePriority
        ? si
          ? 'ප්‍රෝටීන් දිවා ආහාරය + වියළි Tissue එකෙන් T-Zone තෙල් ඉවත් කිරීම'
          : 'High-Protein Lunch + Dry Tissue T-Zone Blot'
        : si
        ? 'චිකන් දිවා ආහාරය (+35g ප්‍රෝටීන්) + වතුරෙන් කට සේදීම'
        : 'Chicken Lunch (+35g Protein) + Plate Water Rinse',
    detail:
      skinPriority || nosePriority
        ? si
          ? 'ප්‍රෝටීන් ආහාරය දෙපැත්තෙන්ම සමව සපා, දත් ප්ලේට් වතුරෙන් සෝදා, වියළි tissue එකක් නාසය හා නළල මත සියුම්ව තද කර තෙල් ඉවත් කරන්න.'
          : 'Hit main protein anchor, chew evenly on both sides, rinse dental plate, then gently press (do not rub) a dry tissue over nose & forehead.'
        : si
        ? '35g+ ප්‍රෝටීන් ලබාගෙන දෙපැත්තෙන්ම සමව සපා, ආහාර පසු වතුරෙන් කට හොඳින් සෝදන්න.'
        : 'Hit 35g+ protein, chew evenly on both sides, hard water rinse after eating, light tissue blot if shiny.',
    category: si ? 'සම සහ ආහාර' : 'Skin & Fuel',
    targetMetric: nosePriority ? 'nose' : 'cheeks',
    priority: nosePriority || skinPriority ? tierOf(nosePriority ? 'nose' : 'cheeks') : 'maintain',
    whyForThisFace:
      nosePriority || skinPriority
        ? si
          ? `නාසය (${noseScore.toFixed(1)}) / සම (${cheeksScore.toFixed(1)}) — දවල් තෙල් දිලිසීම සම වියළන්නේ නැතිව ඉවත් කරයි.`
          : `Targets Nose (${noseScore.toFixed(1)}) & Skin (${cheeksScore.toFixed(1)}) — removes midday shine cleanly.`
        : si
        ? 'දත් ප්ලේට් පිරිසිදුකම සහ මාංශ පේශි වර්ධනයට උපකාරී වේ.'
        : 'Supports dental plate hygiene and lean muscle growth.',
    notifyEnabled: true,
  });

  // 7. Extra Priority Boost for #1 Weakest Area
  const weakest = topPriorities[0];
  if (weakest) {
    if (weakest.key === 'eyes') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '15:30',
        period: 'Day',
        days: WORK_DAYS,
        title: si ? 'විනාඩි 2 ඇස් විවේකය (ඇස් අතුල්ලන්න එපා)' : '2-Min Eye Strain Reset (Zero Eye Rubbing)',
        detail: si
          ? 'තිරයෙන් ඉවත ඈතක් තත්පර 20ක් බලා සෙමින් ඇස් 10 වරක් පියවන්න. කවදාවත් ඇස් තදින් අතුල්ලන්න එපා.'
          : 'Look 20ft away for 20s, blink slowly 10×, splash cool water if heavy. Never rub under your eyes.',
        category: si ? 'ඇස් ප්‍රමුඛතාව' : 'Eyes Priority',
        targetMetric: 'eyes',
        priority: 'critical',
        whyForThisFace: si
          ? `ඔබේ #1 වැඩිම දියුණුව ඇස්වලින් (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`
          : `Your #1 biggest upside right now is Eyes (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'lips') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '15:30',
        period: 'Day',
        days: ALL_DAYS,
        title: si ? 'සවස තොල් සත්කාරය + වතුර 2.0L පරීක්ෂාව' : 'Midday Lip Hydration + 2.0L Water Check',
        detail: si
          ? 'වියළි තොල් ලෙවකෑම හෝ හැපීම නවත්වන්න. තුනී Vaseline තට්ටුවක් ගා වතුර 300ml බොන්න.'
          : 'Avoid licking or biting dry lips. Apply a thin balm/Vaseline coat and drink 300ml water.',
        category: si ? 'තොල් ප්‍රමුඛතාව' : 'Lips Priority',
        targetMetric: 'lips',
        priority: 'critical',
        whyForThisFace: si
          ? `ඔබේ #1 වැඩිම දියුණුව තොල්වලින් (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`
          : `Your #1 biggest upside right now is Lips (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'cheeks' || weakest.key === 'nose') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '16:00',
        period: 'Day',
        days: WORK_DAYS,
        title: si ? 'සවස තෙල් Tissue Press + මුහුණ අතගෑමෙන් වැළකීම' : 'Afternoon Oil Blot + Hands-Off Face',
        detail: si
          ? 'පිරිසිදු tissue එකකින් නාසය සහ කම්මුල්වල තෙල් සියුම්ව ඉවත් කරන්න. දුරකථන තිරය පිරිසිදුව තබාගෙන මුහුණ අතගාන්න එපා.'
          : 'Press a clean dry tissue gently on nose and cheeks. Keep phone screen clean and hands off your face.',
        category: si ? 'සම ප්‍රමුඛතාව' : 'Skin Priority',
        targetMetric: weakest.key,
        priority: 'critical',
        whyForThisFace: si
          ? `ඔබේ #1 වැඩිම දියුණුව ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`
          : `Your #1 biggest upside right now is ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'hair') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '20:00',
        period: 'PM',
        days: ALL_DAYS,
        title: si ? 'කොණ්ඩය අවුල් වීම වැළැක්වීම (සුමුදු කොට්ට උරය)' : 'Hair Frizz Guard (Smooth Pillowcase)',
        detail: si
          ? 'රළු තුවායකින් කොණ්ඩය අතුල්ලන්න හෝ වියළිව පීරන්න එපා. පිරිසිදු සුමුදු කොට්ට උරයක නිදා ගැනීමෙන් කැරලි පිළිවෙලට තිබේ.'
          : 'Avoid rough towel rubbing or dry brushing. Sleeping on a smooth clean pillowcase keeps curls intact.',
        category: si ? 'කොණ්ඩය ප්‍රමුඛතාව' : 'Hair Priority',
        targetMetric: 'hair',
        priority: 'critical',
        whyForThisFace: si
          ? `ඔබේ #1 වැඩිම දියුණුව කොණ්ඩයෙන් (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`
          : `Your #1 biggest upside right now is Hair (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'jawline' || weakest.key === 'symmetry') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '16:00',
        period: 'Day',
        days: WORK_DAYS,
        title: si ? 'සවස ඉරියව් පරීක්ෂාව: උරහිස් පිටුපසට සහ කෙළින් බෙල්ල' : 'Desk Posture Check: Shoulders Back & Tall Neck',
        detail: si
          ? 'පරිගණකය දෙස නැමී සිටීම නවත්වා කන් උරහිස්වලට කෙළින් තබා ගන්න. දිව සැහැල්ලුවෙන් තල්ලේ තබා නාසයෙන් හුස්ම ගන්න.'
          : 'Undo screen slouch: align ears over shoulders, relax jaw, rest tongue lightly on palate, nose-breathe.',
        category: si ? 'ඉරියව් ප්‍රමුඛතාව' : 'Posture Priority',
        targetMetric: weakest.key,
        priority: 'critical',
        whyForThisFace: si
          ? `ඔබේ #1 වැඩිම දියුණුව ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`
          : `Your #1 biggest upside right now is ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    }
  }

  // 8. 17:30 PM — Workout
  routines.push({
    id: 'scan-day-workout',
    time: '17:30',
    period: 'Day',
    days: GYM_DAYS,
    title: si ? 'ව්‍යායාම පෙර වතුර (2.2L) + මැණික් කටු Warm-up + පුහුණුව' : 'Pre-Workout Water (2.2L) + Wrist Warm-Up + Training',
    detail: si
      ? 'විනාඩි 3–5ක් මැණික් කටු warm-up කරන්න. පළල් උරහිස් සහ සිහින් ශක්තිමත් ඇඟ මුහුණේ සහ හනු රේඛාවේ පෙනුම දෙගුණ කරයි.'
      : '3–5 min wrist warm-up before pulling/dips. Wider shoulders and lean muscle sharpen jawline presence naturally.',
    category: si ? 'ව්‍යායාම' : 'Train',
    targetMetric: 'jawline',
    priority: jawCritical ? 'focus' : 'maintain',
    whyForThisFace: si
      ? 'උරහිස් සහ ශරීර හැඩය වර්ධනය වීමෙන් මුහුණ වඩාත් තියුණු ලෙස පෙනේ.'
      : 'Builds the shoulder frame that sharpens face and jaw definition.',
    notifyEnabled: true,
  });

  // 9. Wed 20:15 — Midweek Grooming
  routines.push({
    id: 'scan-wed-midweek-groom',
    time: '20:15',
    period: 'Weekly',
    days: ['Wed'],
    title: hairCritical
      ? si
        ? 'බදාදා කොණ්ඩය සේදීම #1 + Conditioner + තෙත Scrunch + රැවුල පිරිසිදු කිරීම'
        : 'Wed Hair Wash #1 + Conditioner + Wet Scrunch + Beard Tidy'
      : si
      ? 'බදාදා කොණ්ඩය සේදීම #1 + කම්මුල්/බෙල්ලේ රැවුල සැකසීම'
      : 'Wed Hair Wash #1 + 3-Min Cheek & Neck Beard Tidy',
    detail: hairCritical
      ? si
        ? 'හිස්කබල පමණක් ෂැම්පු කර conditioner විනාඩි 3ක් තබා සෝදන්න. තෙත කොණ්ඩයට ක්‍රීම් ගා scrunch කර කම්මුල්/බෙල්ලේ අමතර රෝම ඉවත් කරන්න.'
        : 'Shampoo scalp only, condition ends 3 min, apply cream soaking wet and scrunch. Quick tidy on stray cheek/neck hairs.'
      : si
      ? 'කම්මුල් සහ බෙල්ලේ අමතර රෝම පිරිසිදු කර නිකටේ රැවුල සමතලා හැඩයට තබා ගන්න.'
      : 'Clean stray cheek hairs and neckline 2 fingers above Adam’s apple. Keep goatee bottom flat/rounded.',
    category: si ? 'සති මැද සත්කාර' : 'Midweek',
    targetMetric: hairScore <= jawScore ? 'hair' : 'jawline',
    priority: hairScore <= jawScore ? tierOf('hair') : tierOf('jawline'),
    whyForThisFace: hairCritical
      ? si
        ? `කොණ්ඩය (${hairScore.toFixed(1)}/10) — සතියට 2× නිවැරදිව සේදීමෙන් දිලිසෙන කැරලි ලැබේ.`
        : `Hair (${hairScore.toFixed(1)}/10) — 2×/wk conditioned wet styling lifts curl quality fast.`
      : si
      ? `හනු රේඛාව (${jawScore.toFixed(1)}/10) — සතිය මැද පිරිසිදු දාර පවත්වා ගනී.`
      : `Keeps Jawline (${jawScore.toFixed(1)}/10) framing sharp all week.`,
    notifyEnabled: true,
  });

  // 10. 21:05 PM — Straight to shower FIRST (before phone!) + PM Skin + Dinner & Clothes Prep
  routines.push({
    id: 'scan-pm-shower-skin',
    time: '21:05',
    period: 'PM',
    days: ALL_DAYS,
    title:
      skinPriority || raw.textureLevel === 'uneven'
        ? si
          ? 'ගෙදර ආ ගමන් මුලින්ම නාගන්න (Phone පසුව) + PM Face Wash + රාත්‍රී ආහාරය'
          : 'HOME → Shower FIRST (No Phone Yet) + 60s PM Cleanse + Protein Dinner'
        : si
        ? 'ගෙදර ආ ගමන් මුලින්ම නාගන්න (Phone පසුව) + ප්‍රෝටීන් රාත්‍රී ආහාරය + හෙට ඇඳුම්'
        : 'HOME → Shower FIRST (No Phone Yet) + Protein Dinner + Lay Out Clothes',
    detail:
      skinPriority || raw.textureLevel === 'uneven'
        ? si
          ? 'රෑ 9 ට ගෙදර ආ ගමන් දුරකථනය මේසයෙන් තබා 9:05 ට කෙළින්ම නා 60s gel wash ගාන්න. 9:25 ට ප්‍රෝටීන් රාත්‍රී ආහාරය + හෙට ඇඳුම් ලෑස්ති කර 9:50–10:30 phone බලන්න.'
          : 'Drop bag & phone on desk at 9 PM → step straight into shower FIRST at 9:05 with 60s gel wash. Eat high-protein dinner at 9:25 + lay out tomorrow’s clothes, then enjoy phone 9:50–10:30 ONLY.'
        : si
        ? 'රෑ 9 ට ගෙදර ආ ගමන් phone බලන්න කලින් 9:05 ට නාගන්න. 9:25 ට ප්‍රෝටීන් ආහාරය + හෙට ඇඳුම් ලෑස්ති කරන්න (රෑ 1 වෙනකල් scroll වීම නවතී).'
        : 'Shower FIRST at 9:05 PM before touching your phone. Eat protein dinner at 9:25 + lay out tomorrow’s clothes in 3 min — kills the 9 PM → 1 AM scroll trap.',
    category: si ? 'සම සහ ආහාර' : 'Skin & Fuel',
    targetMetric: 'cheeks',
    priority: tierOf('cheeks'),
    whyForThisFace: skinPriority
      ? si
        ? `සම (${cheeksScore.toFixed(1)}/10) — රාත්‍රී දූවිල්ල හා තෙල් ඉවත් කිරීමෙන් රෑට සම අලුත්වැඩියා වේ.`
        : `Skin (${cheeksScore.toFixed(1)}/10) recovers overnight once dust and oil are removed cleanly.`
      : si
      ? `සමේ පිරිසිදුකම (${cheeksScore.toFixed(1)}/10) සහ ශරීර ප්‍රකෘතිය රකී.`
      : `Protects clear skin (${cheeksScore.toFixed(1)}/10) and recovery.`,
    notifyEnabled: true,
  });

  // 11. 22:00 PM — Lips, Teeth & Eye Care
  routines.push({
    id: 'scan-pm-lips-eyes-seal',
    time: '22:00',
    period: 'PM',
    days: ALL_DAYS,
    title: lipsPriority
      ? si
        ? 'මෘදු තෙත රෙද්දෙන් තොල් පිසීම + ඝන Vaseline + දත් මැදීම'
        : 'Gentle Warm-Cloth Lip Wipe + Thick Vaseline + Night Brush'
      : eyesCritical
      ? si
        ? 'දත් ප්ලේට් මැදීම + ඇස් යට සියුම් Moisturiser + තොල්වලට Vaseline'
        : 'Night Brush + Gentle Under-Eye Moisturiser Tap + Lip Vaseline'
      : si
      ? 'රාත්‍රී දත් මැදීම (ප්ලේට් වටා) + තොල් සහ අත්වලට Vaseline'
      : 'Night Brush (Plate Edges) + Vaseline on Lips & Hands',
    detail: lipsPriority
      ? si
        ? 'දත් මැදීමෙන් පසු තෙත මෘදු තුවායකින් තොල් සියුම්ව පිස දමා ඝන Vaseline තට්ටුවක් ගාන්න. දුම්පානයෙන් වළකින්න.'
        : 'After brushing, gently wipe lips with a damp soft cloth and seal with a generous coat of Vaseline overnight. Zero smoking.'
      : eyesCritical
      ? si
        ? 'විනාඩි 2ක් දත් ප්ලේට් වටා මදින්න. ඇඟිලි තුඩෙන් සියුම්ව ඇස් යට moisturiser බිංදුවක් තබා තොල්වලට Vaseline ගාන්න.'
        : '2-min plate-safe brush. Gently tap a tiny drop of plain moisturiser under eyes (no pulling) + seal lips with Vaseline.'
      : si
      ? 'විනාඩි 2ක් දත් මැද තොල් හා අත්වලට Vaseline ගාන්න. අවසන් වතුර ටික බොන්න.'
      : '2-min plate-safe brush + plain Vaseline on lips and hands overnight.',
    category: si ? 'තොල් සහ දත්' : 'Lips & Teeth',
    targetMetric: lipsScore <= eyesScore ? 'lips' : 'eyes',
    priority: lipsScore <= eyesScore ? tierOf('lips') : tierOf('eyes'),
    whyForThisFace: lipsPriority
      ? si
        ? `තොල් ${lipsScore.toFixed(1)}/10 — රාත්‍රී Vaseline මගින් දින 7 කින් වියළි බව නැති වේ.`
        : `Lips scored ${lipsScore.toFixed(1)}/10 — overnight Vaseline clears dryness within a week.`
      : eyesCritical
      ? si
        ? `ඇස් (${eyesScore.toFixed(1)}/10) රාත්‍රී විවේකයේදී ඇස් යට සම ආරක්ෂා කරයි.`
        : `Protects thin under-eye skin while Eyes (${eyesScore.toFixed(1)}/10) recover overnight.`
      : si
      ? `තොල් (${lipsScore.toFixed(1)}/10) සුමුදුව තබා ගනී.`
      : `Keeps Lips (${lipsScore.toFixed(1)}/10) hydrated.`,
    notifyEnabled: true,
  });

  // 12. 22:30 / 22:45 PM — Sleep Lock
  routines.push({
    id: 'scan-pm-sleep-lock',
    time: '22:30',
    period: 'PM',
    days: ALL_DAYS,
    title: eyesCritical
      ? si
        ? '22:30 දුරකථනය ඈතින් තබා නින්ද (පැය 7.25 ඉලක්කය — 10:45 Lights Out)'
        : '10:30 PM Hard Phone Stop + Sleep Lock (Lights Out 10:45 → 6:00 AM)'
      : symPriority
      ? si
        ? '22:30 දුරකථනය ඈතින් + රාත්‍රී සටහන + පිටුපසට හැරී නිදා ගැනීම'
        : '10:30 PM Phone Away + Night Check-In + Sleep on Back'
      : si
      ? '22:30 දුරකථනය ඇඳෙන් ඈතින් + විනාඩි 5 සටහන → 22:45 නින්ද'
      : '10:30 PM Phone Away From Bed + Night Check-In → 10:45 Sleep',
    detail: eyesCritical
      ? si
        ? 'ඇස්වලට විවේකය අවශ්‍ය නිසා නින්ද විනාඩි 30ක් ඉදිරියට ගත්තා. දුරකථනය කාමරයේ අනිත් පැත්තේ තබා පැය 7.5ක් නිදා ගන්න.'
        : 'Moved 30 min earlier because your scan flagged tired eyes. Charge phone across the room — 7.5h sleep fixes 80% of dark circles for free.'
      : symPriority
      ? si
        ? 'එක කම්මුලක් මතම තද කර නිදා ගැනීමෙන් උදේ අසමමිතිය වැඩි වේ. පිරිසිදු කොට්ටයක පිටුපසට හැරී නිදා ගන්න.'
        : 'Crushing one cheek on the pillow worsens morning asymmetry. Start flat on your back with a fresh pillowcase.'
      : si
      ? 'දුරකථනය ඇඳෙන් ඈතින් තබා පැය 7+ නින්ද රැක ගන්න — ඇස්, සම සහ ව්‍යායාම ප්‍රගතියට හොඳම දේ නින්දයි.'
      : 'Charge phone away from bed. 7+ hours deep sleep upgrades eyes, skin and gym recovery together.',
    category: si ? 'නින්ද' : 'Sleep',
    targetMetric: eyesCritical ? 'eyes' : symPriority ? 'symmetry' : 'eyes',
    priority: eyesCritical ? 'critical' : symPriority ? tierOf('symmetry') : 'focus',
    whyForThisFace: eyesCritical
      ? si
        ? `ඇස් ${eyesScore.toFixed(1)}/10 නිසා නින්ද 22:30 ට සකස් කළා — ඇස් පැහැදිලි වීමට හොඳම ක්‍රමය නින්දයි.`
        : `Shifted bedtime to 22:30 because Eyes scored ${eyesScore.toFixed(1)}/10 — sleep is the top eye upgrade.`
      : symPriority
      ? si
        ? `පිටුපසට හැරී නිදා ගැනීමෙන් මුහුණේ සමමිතිය (${symScore.toFixed(1)}/10) රැකේ.`
        : `Back-sleeping protects symmetry (${symScore.toFixed(1)}/10) and prevents cheek creases.`
      : si
      ? 'රාත්‍රී සම සහ ඇස් ප්‍රකෘතිමත් වීමට අත්‍යවශ්‍යයි.'
      : 'Protects overnight skin repair and eye rest.',
    notifyEnabled: true,
  });

  // 13. Sunday 10:00 AM — Weekly Reset + Re-Scan
  const sundayFocusList = topPriorities.map((p) => p.label).join(' · ');
  routines.push({
    id: 'scan-sun-reset',
    time: '10:00',
    period: 'Weekly',
    days: ['Sun'],
    title: si
      ? `ඉරිදා සතිපතා සැකසීම + නව මුහුණු ස්කෑන් (${topPriorities.slice(0, 2).map((p) => p.short).join(' + ')})`
      : `Sunday Reset + Weekly Re-Scan (${topPriorities.slice(0, 2).map((p) => p.short).join(' + ')})`,
    detail: si
      ? `ප්‍රධාන අවධානය (${sundayFocusList}): ෂැම්පු + තෙත scrunch • 3–4mm පිළිවෙල රැවුල • ඇහිබැම මැද පමණක් පිරිසිදු කිරීම • කොට්ට උරය සේදීම • නියපොතු කැපීම • දුම්පානය නැවැත්වීම • උදේ ආලෝකයේ නව මුහුණු ස්කෑන් එක ගෙන ඊළඟ සතියේ සැලසුම යාවත්කාලීන කරන්න.`
      : `Focus (${sundayFocusList}): Shampoo + wet scrunch • 3–4mm flat/rounded goatee • Clean brow center only • Wash pillowcase • Trim nails • Zero Sunday smoke • Run your weekly daylight Face Scan to update next week’s plan.`,
    category: si ? 'ඉරිදා' : 'Sunday',
    targetMetric: topPriorities[0]?.key || 'hair',
    priority: 'focus',
    whyForThisFace: si
      ? `හැම ඉරිදාම නැවත ස්කෑන් කිරීමෙන් ඔබේ දියුණුව අනුව දිනචර්යාව අලුත් වේ.`
      : `Weekly re-scan updates your routine as your lowest areas (${sundayFocusList}) climb.`,
    notifyEnabled: true,
  });

  const preservedCustom = (existingRoutines || []).filter((r) => r.id?.startsWith('custom-'));

  const headline = si
    ? `මෙම මුහුණ සඳහා සැලසුම: ${topPriorities.slice(0, 2).map((p) => p.label).join(' + ')}`
    : `Focus for this face: ${topPriorities.slice(0, 2).map((p) => p.label).join(' + ')}`;

  return {
    routines: [...routines, ...preservedCustom],
    planMeta: {
      scanId: scan?.id || 'custom',
      scanLabel: scan?.label || (si ? 'නවතම ස්කෑන් එක' : 'Latest Face Scan'),
      scanDate: scan?.date || new Date().toISOString().slice(0, 10),
      scanOverall: scan?.overall ?? 6.8,
      scanPotential: scan?.potential ?? 8.7,
      headline,
      topPriorities,
      strengths,
      generatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Re-localizes existing scan-generated routines when toggling EN <-> SI
 * while preserving user-edited times, alert toggles, and custom-* tasks.
 */
export function relocalizeRoutinesForLanguage(currentRoutines, activeScan, lang) {
  if (!activeScan) return { routines: currentRoutines, planMeta: null };
  const fresh = generateRoutineForScan(activeScan, currentRoutines, lang);
  const existingById = Object.fromEntries((currentRoutines || []).map((r) => [r.id, r]));

  const mergedRoutines = fresh.routines.map((item) => {
    if (item.id?.startsWith('custom-')) return item;
    const prev = existingById[item.id];
    if (!prev) return item;
    return {
      ...item,
      time: prev.time ?? item.time,
      notifyEnabled: prev.notifyEnabled ?? item.notifyEnabled,
    };
  });

  return {
    routines: mergedRoutines,
    planMeta: fresh.planMeta,
  };
}

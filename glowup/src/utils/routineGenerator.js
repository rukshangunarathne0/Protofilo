import { DAYS_OF_WEEK, METRIC_KEYS } from '../data/rukshanProfile.js';

const ALL_DAYS = [...DAYS_OF_WEEK];
const WORK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const GYM_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const METRIC_META = Object.fromEntries(METRIC_KEYS.map((m) => [m.key, m]));

function getPriorityTier(rankIndex) {
  if (rankIndex <= 1) return 'critical'; // Top #1 & #2 weakest areas
  if (rankIndex === 2) return 'focus'; // #3 weakness
  return 'maintain';
}

function getActionSummary(key, score, raw = {}) {
  switch (key) {
    case 'eyes':
      return raw.restPercent != null && raw.restPercent < 82
        ? `Under-eye rest at ${raw.restPercent}% — lock 7.5h sleep, 10s×3 cold splash & clean brow center.`
        : 'Cold morning splash, gentle under-eye hydration & strict phone-away sleep window.';
    case 'jawline':
      return raw.jawSharpness === 'soft'
        ? 'Soft jaw edge detected — cut sugar bloat, hit 3.0L water, clean neckline & wall posture.'
        : 'Keep jaw razor-sharp with flat 3–4mm goatee framing, 3.0L water & neck/shoulder training.';
    case 'hair':
      return raw.sideHairBulk === 'wide'
        ? 'Wide side silhouette detected — mid-low taper haircut + wet curl scrunch (zero dry combing).'
        : 'Hydrated 2×/wk wash, wet cream scrunch & zero dry brushing to lock curl definition.';
    case 'cheeks':
      return raw.oilLevel === 'high'
        ? 'High surface shine detected — AM/PM gel cleanse, midday tissue blot, ≤3 sugar spoons & fresh pillowcase.'
        : 'Gentle gel wash, lightweight oil-free moisturiser, matte SPF & weekly pillowcase wash.';
    case 'nose':
      return raw.noseGlare === 'shiny'
        ? 'T-zone glare detected — gentle nose-crease cleanse, midday dry tissue press & zero squeezing.'
        : 'Keep T-zone matte & clean pores gently without squeezing or harsh strips.';
    case 'lips':
      return raw.lipHydration === 'dry'
        ? 'Dry lip tone detected — nightly Vaseline seal, 3.0L hydration, zero smoking & plate-safe brushing.'
        : 'Nightly Vaseline barrier, post-meal water rinse & clean upper-lip line.';
    case 'symmetry':
      return raw.symmetryPct != null && raw.symmetryPct < 88
        ? `Mirror balance at ${raw.symmetryPct}% — back-sleeping habit, even chewing & daily 1-min wall posture.`
        : 'Maintain natural balance with tall neck posture, even chewing & eye-level lighting.';
    default:
      return 'Consistent daily execution.';
  }
}

/**
 * Generates a personalized 7-day routine dynamically tailored to the exact
 * 68-point biometric scores & pixel readings of ANY scanned face.
 * Preserves any user-added custom tasks (`id.startsWith('custom-')`).
 */
export function generateRoutineForScan(scan, existingRoutines = []) {
  const scores = scan?.scores || {};
  const raw = scan?.metricsRaw || {};

  // Rank all 7 facial metrics from lowest (highest leverage to fix) -> highest (strength)
  const ranked = METRIC_KEYS.map((m) => ({
    key: m.key,
    label: m.label,
    short: m.short,
    score: typeof scores[m.key] === 'number' ? scores[m.key] : 7.0,
    target: scan?.potentialScores?.[m.key] ?? 8.5,
  })).sort((a, b) => a.score - b.score);

  const rankByKey = Object.fromEntries(ranked.map((item, idx) => [item.key, idx]));
  const tierOf = (key) => getPriorityTier(rankByKey[key] ?? 5);

  const topPriorities = ranked.slice(0, 3).map((item, idx) => ({
    ...item,
    rank: idx + 1,
    priority: getPriorityTier(idx),
    actionSummary: getActionSummary(item.key, item.score, raw),
  }));

  const strengths = ranked.slice(-2).reverse();

  const routines = [];

  // 1. 06:20 AM — EYES & JAWLINE WAKE-UP PROTOCOL (intensity adapts to Eyes & Jaw scores)
  const eyesScore = scores.eyes ?? 7.0;
  const jawScore = scores.jawline ?? 7.0;
  const eyesCritical = tierOf('eyes') === 'critical' || (raw.restPercent != null && raw.restPercent < 82);
  const jawCritical = tierOf('jawline') === 'critical' || jawScore < 7.0;

  routines.push({
    id: 'scan-am-wake-debloat',
    time: '06:20',
    period: 'AM',
    days: ALL_DAYS,
    title: eyesCritical
      ? '500ml Water + Extended Cold Splash (15s × 3) + Cool Spoon Eye Depuff'
      : jawCritical
      ? '600ml Water + Cold Splash (10s × 3) + Jaw Debloat Flush'
      : '500ml Water + Cold Water Splash (10s × 3)',
    detail: eyesCritical
      ? 'Drink 1 big glass on waking, splash icy water 3×15s over eyes & upper cheeks, then gently press chilled backs of spoons under eyes for 30s to erase morning shadows.'
      : jawCritical
      ? 'Flush overnight sodium bloat immediately with 600ml water + 3 cold splashes along jaw & cheeks. Zero morning sugar drinks.'
      : 'Drink 1 big glass immediately on waking, then 3 quick 10-second cold splashes to wake skin and keep eyes sharp.',
    category: eyesCritical ? 'Eyes Priority' : jawCritical ? 'Jaw Priority' : 'Eyes & Jaw',
    targetMetric: eyesScore <= jawScore ? 'eyes' : 'jawline',
    priority: eyesScore <= jawScore ? tierOf('eyes') : tierOf('jawline'),
    whyForThisFace: eyesCritical
      ? `Eyes scored ${eyesScore.toFixed(1)}/10${raw.restPercent ? ` (${raw.restPercent}% under-eye rest)` : ''} — upgraded AM cold recovery.`
      : jawCritical
      ? `Jawline scored ${jawScore.toFixed(1)}/10 — early hydration flush pulls water weight off the lower face.`
      : `Maintains strong Eyes (${eyesScore.toFixed(1)}) & Jaw (${jawScore.toFixed(1)}) every morning.`,
    notifyEnabled: true,
  });

  // 2. 06:28 AM — SKIN, CHEEKS, NOSE & TEETH PROTOCOL (adapts to Oil / Texture / Nose glare)
  const cheeksScore = scores.cheeks ?? 7.0;
  const noseScore = scores.nose ?? 7.0;
  const skinPriority = tierOf('cheeks') === 'critical' || tierOf('nose') === 'critical' || raw.oilLevel === 'high';

  routines.push({
    id: 'scan-am-skin-cleanse',
    time: '06:28',
    period: 'AM',
    days: ALL_DAYS,
    title:
      raw.oilLevel === 'high' || cheeksScore < 6.6
        ? '60s Gentle Gel Cleanse (Focus T-Zone/Nose) + Oil-Free Moisturiser + Teeth Brush'
        : 'Gentle Gel Cleanser + Light Moisturiser + 2-Min Plate-Safe Brush',
    detail:
      raw.oilLevel === 'high' || raw.noseGlare === 'shiny'
        ? 'Massage mild gel cleanser for a full 60s around oily nose creases & cheeks (never harsh bar soap), pat dry with clean towel, apply thin oil-free gel moisturiser + matte SPF. Brush gently around teeth plate.'
        : 'Quick gentle gel wash + light moisturiser (+ matte SPF when outdoors) and careful 2-min brushing along teeth plate edges.',
    category: skinPriority ? 'Skin & T-Zone Priority' : 'Skin & Teeth',
    targetMetric: cheeksScore <= noseScore ? 'cheeks' : 'nose',
    priority: cheeksScore <= noseScore ? tierOf('cheeks') : tierOf('nose'),
    whyForThisFace:
      raw.oilLevel === 'high'
        ? `Cheeks ${cheeksScore.toFixed(1)}/10 with high surface shine — 60s gel wash cuts grease without irritating skin.`
        : raw.noseGlare === 'shiny'
        ? `Nose T-zone glare detected (${noseScore.toFixed(1)}/10) — targeted matte cleanse keeps shine off camera.`
        : `Keeps skin barrier smooth (${cheeksScore.toFixed(1)}/10) & smile clean.`,
    notifyEnabled: true,
  });

  // 3. 06:38 AM — HAIR STYLING PROTOCOL (adapts to Hair score, side bulk, curl clarity)
  const hairScore = scores.hair ?? 7.0;
  const hairCritical = tierOf('hair') === 'critical' || hairScore < 6.7 || raw.sideHairBulk === 'wide';

  routines.push({
    id: 'scan-am-hair',
    time: '06:38',
    period: 'AM',
    days: ALL_DAYS,
    title: hairCritical
      ? 'Wet Curl Reset + Side Flatten (Zero Dry Combing • Lock Top Volume)'
      : 'Quick Wet-Hand Curl Scrunch (Hands Off Until Dry)',
    detail:
      raw.sideHairBulk === 'wide'
        ? 'Dampen hair evenly, apply pea-size curl cream, scrunch TOP curls upward for square height while smoothing sides flat behind ears. Hands off until 100% dry — book a mid-low taper cut if sides still puff out.'
        : hairCritical
        ? 'Wet hands thoroughly, work a tiny dab of cream through damp ends, scrunch upward for crisp glossy ringlets. Never brush dry curls.'
        : 'Light water mist + 10-second upward scrunch to keep natural curl definition clean all day.',
    category: hairCritical ? 'Hair Priority' : 'Hair',
    targetMetric: 'hair',
    priority: tierOf('hair'),
    whyForThisFace:
      raw.sideHairBulk === 'wide'
        ? `Hair scored ${hairScore.toFixed(1)}/10 with wide side silhouette — flattening sides & lifting top adds instant framing.`
        : hairCritical
        ? `Hair is a top upgrade lever (${hairScore.toFixed(1)} → ${(scan?.potentialScores?.hair ?? 8.8).toFixed(1)}) — wet scrunch boosts curl clarity fast.`
        : `Hair is already strong (${hairScore.toFixed(1)}/10) — fast maintenance only.`,
    notifyEnabled: true,
  });

  // 4. 06:46 AM — POSTURE, SYMMETRY & JAW ALIGNMENT (adapts to Jawline & Symmetry)
  const symScore = scores.symmetry ?? 7.4;
  const symPriority = tierOf('symmetry') === 'critical' || (raw.symmetryPct != null && raw.symmetryPct < 88);

  routines.push({
    id: 'scan-am-posture-frame',
    time: '06:46',
    period: 'AM',
    days: WORK_DAYS,
    title: symPriority
      ? '2-Min Wall Posture + Neck Alignment + Clean Fitted Outfit'
      : jawCritical
      ? '90s Wall Posture + Chin Tuck Drill + Crisp Framing Outfit'
      : '1-Min Wall Posture + Tucked Shirt, Watch & Chain',
    detail: symPriority
      ? 'Heels, hips, shoulders & back of head flush against wall for 2 min. Level your shoulders & ears (corrects subtle head tilt), relax tongue lightly on roof of mouth, nose-breathe.'
      : '60–90s wall posture + light chin tuck tightens under-chin skin immediately. Tucked clean polo/shirt + silver watch → leave on time.',
    category: symPriority ? 'Symmetry Priority' : jawCritical ? 'Jaw Priority' : 'Jaw & Style',
    targetMetric: symScore < jawScore ? 'symmetry' : 'jawline',
    priority: symScore < jawScore ? tierOf('symmetry') : tierOf('jawline'),
    whyForThisFace: symPriority
      ? `Symmetry at ${symScore.toFixed(1)}/10 (${raw.symmetryPct ?? 85}% balance) — posture & neck alignment sharpen facial balance.`
      : `Jawline at ${jawScore.toFixed(1)}/10 — tall neck posture sharpens jaw angle instantly.`,
    notifyEnabled: true,
  });

  // 5. 10:30 AM — HYDRATION & ANTI-BLOAT SUGAR GUARD
  routines.push({
    id: 'scan-day-hydrate-sugar',
    time: '10:30',
    period: 'Day',
    days: ALL_DAYS,
    title:
      jawCritical || skinPriority
        ? 'Hit 1.3L Water + Strict Sugar Cap (≤1 Spoon Tea • Zero Sweet Drinks)'
        : 'Hydration Check (Hit 1.2L) + Low-Sugar Tea Rule',
    detail:
      jawCritical || skinPriority
        ? 'High sugar triggers insulin spikes → facial puffiness + oily T-zone + dull skin. Keep water bottle on desk, max 1 spoon sugar in plain tea, rinse with water after.'
        : 'Steady water keeps cheeks lean and lips hydrated. Max 1 spoon sugar in office tea + plain water rinse.',
    category: jawCritical ? 'Jaw Debloat' : skinPriority ? 'Clear Skin' : 'Fuel & Debloat',
    targetMetric: jawScore <= cheeksScore ? 'jawline' : 'cheeks',
    priority: jawCritical || skinPriority ? 'focus' : 'maintain',
    whyForThisFace:
      jawCritical || skinPriority
        ? `Directly supports Jaw (${jawScore.toFixed(1)}) & Skin (${cheeksScore.toFixed(1)}) by blocking sugar-driven bloat & oil.`
        : 'Steady hydration protects skin clarity, jaw leanness & lip moisture.',
    notifyEnabled: true,
  });

  // 6. 13:00 PM — PROTEIN LUNCH + MIDDAY T-ZONE / PLATE CARE
  const nosePriority = tierOf('nose') === 'critical' || raw.noseGlare === 'shiny';
  routines.push({
    id: 'scan-day-lunch-blot',
    time: '13:00',
    period: 'Day',
    days: WORK_DAYS,
    title:
      skinPriority || nosePriority
        ? 'High-Protein Lunch + Dry Tissue T-Zone Blot (Zero Harsh Re-Wash)'
        : 'Chicken Lunch (+35g Protein) + Plate Water Rinse',
    detail:
      skinPriority || nosePriority
        ? 'Hit your main protein anchor, chew evenly on BOTH sides of your jaw, rinse teeth plate with water, then gently PRESS (don’t rub) a dry tissue on nose & forehead to erase midday shine.'
        : 'Hit 35g+ protein anchor, chew evenly on both sides for balanced jaw tone, hard water rinse after eating, light tissue press if shiny.',
    category: nosePriority ? 'Nose & Skin Priority' : 'Skin & Fuel',
    targetMetric: nosePriority ? 'nose' : 'cheeks',
    priority: nosePriority || skinPriority ? tierOf(nosePriority ? 'nose' : 'cheeks') : 'maintain',
    whyForThisFace:
      nosePriority || skinPriority
        ? `Targeted for Nose (${noseScore.toFixed(1)}) / Skin (${cheeksScore.toFixed(1)}) — blotting kills midday glare without over-drying.`
        : 'Protects matte T-zone, dental plate hygiene & lean muscle growth.',
    notifyEnabled: true,
  });

  // 7. 15:30 PM — CONDITIONAL EXTRA MICRO-HABIT FOR THE #1 WEAKEST FEATURE
  const weakest = topPriorities[0];
  if (weakest) {
    if (weakest.key === 'eyes') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '15:30',
        period: 'Day',
        days: WORK_DAYS,
        title: '2-Min Eye Strain Reset (20-20-20 + Zero Eye Rubbing)',
        detail:
          'Look 20 feet away for 20s, blink slowly 10×, splash cool water if screens feel heavy. Never rub under your eyes — rubbing darkens thin under-eye skin.',
        category: 'Eyes #1 Priority',
        targetMetric: 'eyes',
        priority: 'critical',
        whyForThisFace: `Your #1 biggest score jump right now is Eyes (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'lips') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '15:30',
        period: 'Day',
        days: ALL_DAYS,
        title: 'Midday Lip Hydration Re-Seal + Water Check (2.0L)',
        detail:
          'Stop licking or biting dry lips (makes them darker and cracked). Apply a whisper-thin balm/Vaseline coat and drink 300ml water.',
        category: 'Lips #1 Priority',
        targetMetric: 'lips',
        priority: 'critical',
        whyForThisFace: `Your #1 biggest score jump right now is Lips (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'cheeks' || weakest.key === 'nose') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '16:00',
        period: 'Day',
        days: WORK_DAYS,
        title: 'Afternoon Oil Blot + Hands-Off Face Rule',
        detail:
          'Press clean tissue gently across nose bridge & cheeks. Keep phone screen wiped clean and hands off your face during afternoon commute.',
        category: `${METRIC_META[weakest.key].short} #1 Priority`,
        targetMetric: weakest.key,
        priority: 'critical',
        whyForThisFace: `Your #1 biggest score jump right now is ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'hair') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '20:00',
        period: 'PM',
        days: ALL_DAYS,
        title: 'Hair Frizz Guard: Smooth Pillowcase + Zero Dry Brushing',
        detail:
          'Avoid dry combing or rubbing your hair dry with a rough towel. Use a clean smooth pillowcase or soft cotton tee so curls keep shape & shine tomorrow morning.',
        category: 'Hair #1 Priority',
        targetMetric: 'hair',
        priority: 'critical',
        whyForThisFace: `Your #1 biggest score jump right now is Hair (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    } else if (weakest.key === 'jawline' || weakest.key === 'symmetry') {
      routines.push({
        id: 'scan-day-priority-boost',
        time: '16:00',
        period: 'Day',
        days: WORK_DAYS,
        title: 'Desk Posture Check: Shoulders Back, Tall Neck & Even Jaw',
        detail:
          'Undo forward-head screen slouch: pull ears directly over shoulders, relax jaw (teeth lightly apart, tongue gently on palate, nose-breathing).',
        category: `${METRIC_META[weakest.key].short} #1 Priority`,
        targetMetric: weakest.key,
        priority: 'critical',
        whyForThisFace: `Your #1 biggest score jump right now is ${weakest.label} (${weakest.score.toFixed(1)} → ${weakest.target.toFixed(1)}).`,
        notifyEnabled: true,
      });
    }
  }

  // 8. 17:30 PM — WORKOUT / SHOULDER FRAME BUILDER
  routines.push({
    id: 'scan-day-workout',
    time: '17:30',
    period: 'Day',
    days: GYM_DAYS,
    title: 'Pre-Workout Water (2.2L) + Wrist Warm-Up + Shoulder/Pull Training',
    detail:
      '3–5 min wrist prep before pulling/dips. Wide shoulders, upper back & lean bodyfat multiply jawline and face attractiveness faster than any gadget.',
    category: 'Workout & Frame',
    targetMetric: 'jawline',
    priority: jawCritical ? 'focus' : 'maintain',
    whyForThisFace: 'Builds the lean upper-body frame that makes your face & jawline look sharper.',
    notifyEnabled: true,
  });

  // 9. 20:15 PM (Wed) — MIDWEEK HAIR & GROOMING TUNING
  routines.push({
    id: 'scan-wed-midweek-groom',
    time: '20:15',
    period: 'Weekly',
    days: ['Wed'],
    title: hairCritical
      ? 'Wed Hair Wash #1 + Conditioner (3 Min) + Wet Curl Scrunch + Beard Tidy'
      : jawCritical
      ? 'Wed 5-Min Jawline Beard Edge + Cheek/Neck Cleanup + Hair Rinse'
      : 'Wed Hair Wash #1 + 3-Min Cheek & Neck Tidy',
    detail: hairCritical
      ? 'Shampoo scalp only, condition mid-lengths/ends for 3 min, apply cream soaking wet and scrunch. Quick no-guard tidy on stray cheek/neck hairs.'
      : 'Clean stray cheek hairs & sharpen neckline 2 fingers above Adam’s apple. Keep chin goatee bottom flat/rounded (never pointy).',
    category: hairCritical ? 'Hair Priority' : jawCritical ? 'Jaw Priority' : 'Hair & Jaw',
    targetMetric: hairScore <= jawScore ? 'hair' : 'jawline',
    priority: hairScore <= jawScore ? tierOf('hair') : tierOf('jawline'),
    whyForThisFace: hairCritical
      ? `Hair (${hairScore.toFixed(1)}/10) gains huge shine from 2×/wk conditioned wet styling.`
      : `Midweek clean edges lock Jawline (${jawScore.toFixed(1)}/10) framing all week.`,
    notifyEnabled: true,
  });

  // 10. 20:45 PM — POST-COMMUTE SHOWER + PM SKIN RECOVERY
  routines.push({
    id: 'scan-pm-shower-skin',
    time: '20:45',
    period: 'PM',
    days: ALL_DAYS,
    title:
      skinPriority || raw.textureLevel === 'uneven'
        ? 'Post-Commute Shower + Deep Gentle PM Cleanse + Oil-Free Moisturiser'
        : 'Post-Work Shower + PM Gel Wash + Protein Dinner',
    detail:
      skinPriority || raw.textureLevel === 'uneven'
        ? 'Remove every trace of road dust, sweat & nose oil with a calm 60s gel wash. Apply oil-free moisturiser (+ 2% Salicylic Acid 2–3 nights/wk once you have it). Keep dinner high-protein & low-sugar.'
        : 'Wash off dust & sweat, lock in light moisturiser, finish protein dinner & cap evening Nestomalt at ≤1–2 spoons sugar.',
    category: skinPriority ? 'Skin Priority' : 'Skin & Fuel',
    targetMetric: 'cheeks',
    priority: tierOf('cheeks'),
    whyForThisFace: skinPriority
      ? `Cheeks/Skin (${cheeksScore.toFixed(1)}/10) recover overnight once dust & oil are removed cleanly.`
      : `Protects matte skin clarity (${cheeksScore.toFixed(1)}/10) & muscle recovery.`,
    notifyEnabled: true,
  });

  // 11. 22:00 PM — LIPS, TEETH & UNDER-EYE NIGHT REPAIR
  const lipsScore = scores.lips ?? 7.0;
  const lipsPriority = tierOf('lips') === 'critical' || raw.lipHydration === 'dry';

  routines.push({
    id: 'scan-pm-lips-eyes-seal',
    time: '22:00',
    period: 'PM',
    days: ALL_DAYS,
    title: lipsPriority
      ? 'Gentle Warm-Cloth Lip Buff + Thick Overnight Vaseline Seal + Plate Brush'
      : eyesCritical
      ? 'Night Plate Brush + Gentle Under-Eye Moisturiser Tap + Vaseline on Lips'
      : 'Night Brush (Plate Edges) + Vaseline on Lips & Hands',
    detail: lipsPriority
      ? 'Once wet after brushing, wipe lips super gently with damp soft towel (zero harsh scrubbing), then apply a generous Vaseline coat to repair dryness overnight. Zero smoking.'
      : eyesCritical
      ? 'Brush 2 min around teeth plate. Lightly tap a rice-grain drop of plain moisturiser under eyes (ring finger, zero pulling) + seal lips with Vaseline.'
      : '2-min plate-safe brush + plain Vaseline on lips & hands overnight. Finish final water sips.',
    category: lipsPriority ? 'Lips Priority' : eyesCritical ? 'Eyes & Lips' : 'Lips & Teeth',
    targetMetric: lipsScore <= eyesScore ? 'lips' : 'eyes',
    priority: lipsScore <= eyesScore ? tierOf('lips') : tierOf('eyes'),
    whyForThisFace: lipsPriority
      ? `Lips scored ${lipsScore.toFixed(1)}/10 — overnight occlusive Vaseline lock transforms dryness within 7 days.`
      : eyesCritical
      ? `Protects thin under-eye skin while Eyes (${eyesScore.toFixed(1)}/10) recover overnight.`
      : `Keeps Lips (${lipsScore.toFixed(1)}/10) smooth & hydrated.`,
    notifyEnabled: true,
  });

  // 12. 22:45 / 23:00 PM — SLEEP LOCK (EARLIER IF EYES ARE PRIORITY!)
  routines.push({
    id: 'scan-pm-sleep-lock',
    time: eyesCritical ? '22:30' : '23:00',
    period: 'PM',
    days: ALL_DAYS,
    title: eyesCritical
      ? 'EARLY SLEEP LOCK (7.5h Target) — Phone Across Room + Back-Sleep Check'
      : symPriority
      ? '5-Min Diary + Phone Away + Sleep on Back (Fresh Pillowcase)'
      : '5-Min Diary (/4 Score) + Phone AWAY From Bed',
    detail: eyesCritical
      ? 'Shifted 30 min earlier because your scan flagged tired eyes. Charge phone across the room, skip TikTok/bedtime scrolling — 7.5 hours sleep fixes 80% of dark circles for Rs.0.'
      : symPriority
      ? 'Sleeping crushed on one cheek night after night worsens morning facial asymmetry & side puffiness. Start flat on your back with a clean pillowcase.'
      : 'Charge phone away from bed. Protect 7+ hours deep sleep — it upgrades eyes, skin texture & gym recovery simultaneously.',
    category: eyesCritical ? 'Eyes #1 Recovery' : symPriority ? 'Symmetry & Sleep' : 'Eyes & Sleep',
    targetMetric: eyesCritical ? 'eyes' : symPriority ? 'symmetry' : 'eyes',
    priority: eyesCritical ? 'critical' : symPriority ? tierOf('symmetry') : 'focus',
    whyForThisFace: eyesCritical
      ? `Auto-moved bedtime to 22:30 because Eyes scored ${eyesScore.toFixed(1)}/10 — sleep is the #1 natural eye upgrade.`
      : symPriority
      ? `Back-sleeping protects facial balance (${symScore.toFixed(1)}/10) & prevents morning cheek creases.`
      : 'Protects overnight skin repair, eye brightness & testosterone recovery.',
    notifyEnabled: true,
  });

  // 13. SUNDAY 10:00 AM — FULL FACE-SPECIFIC SUNDAY RESET
  const sundayFocusList = topPriorities.map((p) => p.label).join(' • ');
  routines.push({
    id: 'scan-sun-reset',
    time: '10:00',
    period: 'Weekly',
    days: ['Sun'],
    title: `Sunday Full Reset + Weekly Re-Scan (Focus: ${topPriorities
      .slice(0, 2)
      .map((p) => p.short)
      .join(' + ')})`,
    detail: `Priority checks (${sundayFocusList}): Shampoo + conditioned wet curl scrunch • Trim goatee 3–4mm flat/rounded (clean cheek & neckline) • Clean ONLY brow center • Fresh pillowcase wash • Short nails • Zero Sunday smoke • Run your 7-day Face Scan in morning daylight to auto-update next week’s routine!`,
    category: 'Sunday Reset',
    targetMetric: topPriorities[0]?.key || 'hair',
    priority: 'focus',
    whyForThisFace: `Re-scans your face every Sunday to shift routine intensity as your weakest scores (${sundayFocusList}) climb.`,
    notifyEnabled: true,
  });

  // Keep any custom tasks the user created manually
  const preservedCustom = (existingRoutines || []).filter((r) => r.id?.startsWith('custom-'));

  const headline = `Custom Plan Built for Your Face: Fix ${topPriorities
    .slice(0, 2)
    .map((p) => p.label)
    .join(' + ')}`;

  return {
    routines: [...routines, ...preservedCustom],
    planMeta: {
      scanId: scan?.id || 'custom',
      scanLabel: scan?.label || 'Latest Face Scan',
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

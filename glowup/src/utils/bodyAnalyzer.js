export const BODY_PARTS = [
  { key: 'chest', label: 'Chest', labelSi: 'පපුව', short: 'CHEST', shortSi: 'පපුව' },
  { key: 'back', label: 'Back', labelSi: 'පිටුපස', short: 'BACK', shortSi: 'පිටුපස' },
  { key: 'shoulders', label: 'Shoulders', labelSi: 'උරහිස්', short: 'SHLDR', shortSi: 'උරහිස්' },
  { key: 'arms', label: 'Arms', labelSi: 'අත්', short: 'ARMS', shortSi: 'අත්' },
  { key: 'core', label: 'Core', labelSi: 'උදරය', short: 'CORE', shortSi: 'උදරය' },
  { key: 'legs', label: 'Legs', labelSi: 'කකුල්', short: 'LEGS', shortSi: 'කකුල්' },
];

export const RANK_LADDER = [
  { id: 'iron', min: 0, max: 4.0, name: 'Iron', nameSi: 'Iron', color: '#71717A', bg: '#27272F' },
  { id: 'bronze', min: 4.0, max: 5.2, name: 'Bronze', nameSi: 'Bronze', color: '#CD7F32', bg: '#2A1E15' },
  { id: 'silver', min: 5.2, max: 6.4, name: 'Silver', nameSi: 'Silver', color: '#CBD5E1', bg: '#24272F' },
  { id: 'gold', min: 6.4, max: 7.4, name: 'Gold', nameSi: 'Gold', color: '#E5A95E', bg: '#2A2215' },
  { id: 'platinum', min: 7.4, max: 8.3, name: 'Platinum', nameSi: 'Platinum', color: '#60A5FA', bg: '#162230' },
  { id: 'diamond', min: 8.3, max: 9.1, name: 'Diamond', nameSi: 'Diamond', color: '#A78BFA', bg: '#211A33' },
  { id: 'apex', min: 9.1, max: 10.1, name: 'Apex', nameSi: 'Apex', color: '#34D399', bg: '#142921' },
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

export function getBodyRank(score) {
  const s = clamp(Number(score) || 0, 0, 10);
  const idx = RANK_LADDER.findIndex((r) => s >= r.min && s < r.max);
  const current = RANK_LADDER[idx >= 0 ? idx : RANK_LADDER.length - 1];
  const next = idx >= 0 && idx < RANK_LADDER.length - 1 ? RANK_LADDER[idx + 1] : null;
  const progressPct = next
    ? clamp(Math.round(((s - current.min) / (next.min - current.min)) * 100), 0, 100)
    : 100;
  const toNext = next ? round1(Math.max(0.1, next.min - s)) : 0;
  return { ...current, index: idx >= 0 ? idx : RANK_LADDER.length - 1, next, progressPct, toNext };
}

export function computeOverallBody(scores) {
  const vals = BODY_PARTS.map((p) => Number(scores?.[p.key]) || 4.0);
  return round1(vals.reduce((a, b) => a + b, 0) / vals.length);
}

/**
 * Analyze an optional uploaded/captured body photo locally on-device.
 * Estimates rough shoulder-to-waist taper ratio & creates a private thumbnail.
 */
export function analyzeBodyPhoto(imgEl) {
  const srcW = imgEl.naturalWidth || imgEl.width || 400;
  const srcH = imgEl.naturalHeight || imgEl.height || 500;
  const maxDim = 420;
  const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(120, Math.round(srcW * ratio));
  const h = Math.max(120, Math.round(srcH * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, w, h);

  // Measure horizontal edge contrast density at upper torso (~28% height) vs waist (~55% height)
  const data = ctx.getImageData(0, 0, w, h).data;
  const rowSpanWidth = (yFrac) => {
    const y = clamp(Math.floor(h * yFrac), 2, h - 3);
    const lums = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      lums[x] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    const edgeThreshold = 14;
    let left = Math.floor(w * 0.2);
    let right = Math.floor(w * 0.8);
    for (let x = 4; x < Math.floor(w * 0.48); x++) {
      if (Math.abs(lums[x + 2] - lums[x - 2]) > edgeThreshold) {
        left = x;
        break;
      }
    }
    for (let x = w - 5; x > Math.floor(w * 0.52); x--) {
      if (Math.abs(lums[x + 2] - lums[x - 2]) > edgeThreshold) {
        right = x;
        break;
      }
    }
    return Math.max(20, right - left);
  };

  const upperSpan = rowSpanWidth(0.3);
  const waistSpan = rowSpanWidth(0.55);
  const vTaperRatio = round1(clamp(upperSpan / Math.max(20, waistSpan), 0.95, 1.55));

  // Compact private thumbnail
  const thumb = document.createElement('canvas');
  const tRatio = Math.min(1, 220 / Math.max(w, h));
  thumb.width = Math.round(w * tRatio);
  thumb.height = Math.round(h * tRatio);
  thumb.getContext('2d').drawImage(c, 0, 0, thumb.width, thumb.height);

  return {
    vTaperRatio,
    thumbnailDataUrl: thumb.toDataURL('image/jpeg', 0.7),
  };
}

/**
 * Generates a tailored Gym, Calisthenics, or Hybrid workout plan + starting body ratings
 * from the user's questionnaire answers (+ optional body photo reading).
 */
export function generateCustomWorkoutPlan(answers, bodyPhotoResult = null, lang = 'en') {
  const {
    style = 'hybrid', // 'gym' | 'calisthenics' | 'hybrid'
    goal = 'muscle', // 'muscle' | 'fatloss' | 'strength' | 'athletic'
    pushups = '6-15', // '0-5' | '6-15' | '16-30' | '30+'
    pullups = '0', // '0' | '1-3' | '4-8' | '9+'
    squats = '15-30', // '0-14' | '15-30' | '31+'
    daysPerWeek = 4, // 3 | 4 | 5 | 6
    weakPoints = [], // array of body part keys user wants extra focus on
  } = answers || {};

  const pushScore =
    pushups === '30+' ? 7.6 : pushups === '16-30' ? 6.4 : pushups === '6-15' ? 5.1 : 3.7;
  const pullScore =
    pullups === '9+' ? 7.8 : pullups === '4-8' ? 6.5 : pullups === '1-3' ? 5.2 : 3.6;
  const legScore = squats === '31+' ? 7.0 : squats === '15-30' ? 5.5 : 4.0;
  const taperBonus = bodyPhotoResult?.vTaperRatio
    ? clamp((bodyPhotoResult.vTaperRatio - 1.15) * 1.6, -0.3, 0.5)
    : 0;

  const baseScores = {
    chest: round1(clamp(pushScore + (weakPoints.includes('chest') ? -0.4 : 0), 3.2, 8.6)),
    back: round1(clamp(pullScore + taperBonus + (weakPoints.includes('back') ? -0.4 : 0), 3.2, 8.6)),
    shoulders: round1(
      clamp((pushScore * 0.55 + pullScore * 0.45) + taperBonus + (weakPoints.includes('shoulders') ? -0.4 : 0), 3.2, 8.6)
    ),
    arms: round1(clamp((pushScore * 0.5 + pullScore * 0.5) + (weakPoints.includes('arms') ? -0.4 : 0), 3.2, 8.6)),
    core: round1(clamp((pushScore * 0.45 + legScore * 0.55) + (weakPoints.includes('core') ? -0.4 : 0), 3.4, 8.5)),
    legs: round1(clamp(legScore + (weakPoints.includes('legs') ? -0.4 : 0), 3.2, 8.5)),
  };

  // Build exact exercise libraries for Gym, Calisthenics, and Hybrid
  const GYM_DAYS = [
    {
      day: 'Day 1 — Push (Chest, Shoulders & Triceps)',
      daySi: 'දින 1 — Push (පපුව, උරහිස් සහ Triceps)',
      exercises: [
        { name: 'Barbell / DB Bench Press', defaultWeight: '30kg', targetNote: '4×6–10 controlled reps' },
        { name: 'Incline Dumbbell Press', defaultWeight: '10kg×2', targetNote: '3×8–12 upper chest focus' },
        { name: 'Overhead Shoulder Press', defaultWeight: '10kg×2', targetNote: '3×8–10 strict posture' },
        { name: 'Lateral Dumbbell Raise', defaultWeight: '2×3kg', targetNote: '4×12–15 zero body swing' },
        { name: 'Cable Tricep Pushdown', defaultWeight: '15kg', targetNote: '3×10–14 full lockout' },
      ],
    },
    {
      day: 'Day 2 — Pull (Back & Biceps)',
      daySi: 'දින 2 — Pull (පිටුපස සහ Biceps)',
      exercises: [
        { name: 'Lat Pulldown / Assisted Pull-up', defaultWeight: '35kg', targetNote: '4×8–12 pull elbows down' },
        { name: 'Seated Cable Row', defaultWeight: '30kg', targetNote: '3×10–12 squeeze shoulder blades' },
        { name: 'Face Pulls / Rear Delt Fly', defaultWeight: '12kg', targetNote: '3×12–15 posture & rear delts' },
        { name: 'Dumbbell Bicep Curls', defaultWeight: '7.5kg×2', targetNote: '3×10–12 locked elbows' },
        { name: 'Hammer Curls', defaultWeight: '7.5kg×2', targetNote: '3×10–12 forearm & arm thickness' },
      ],
    },
    {
      day: 'Day 3 — Legs & Core',
      daySi: 'දින 3 — කකුල් සහ Core',
      exercises: [
        { name: 'Goblet / Barbell Squats', defaultWeight: '30kg', targetNote: '4×8–10 deep controlled' },
        { name: 'Romanian Deadlift (RDL)', defaultWeight: '30kg', targetNote: '3×8–10 hamstring stretch' },
        { name: 'Walking Lunges / Leg Press', defaultWeight: 'BW / 50kg', targetNote: '3×10 each leg' },
        { name: 'Standing Calf Raises', defaultWeight: 'BW', targetNote: '3×15–20 pause at top' },
        { name: 'Hanging Leg Raises / Plank', defaultWeight: 'BW', targetNote: '3×10–15 / 60s tight core' },
      ],
    },
  ];

  const CALI_DAYS = [
    {
      day: 'Day 1 — Push & Planche Foundation',
      daySi: 'දින 1 — Push සහ Planche පදනම',
      exercises: [
        { name: 'Push-ups / Pseudo Planche Push-ups', defaultWeight: 'BW', targetNote: '4× max clean reps (chest to floor)' },
        { name: 'Bodyweight / Bench Dips', defaultWeight: 'BW', targetNote: '4×6–12 full depth' },
        { name: 'Pike Push-ups', defaultWeight: 'BW', targetNote: '3×6–10 builds shoulder strength' },
        { name: 'Planche Lean / Frog Stand', defaultWeight: 'BW (sec)', targetNote: '4×15–25s straight arms' },
        { name: 'Diamond Push-ups', defaultWeight: 'BW', targetNote: '3×8–12 triceps focus' },
      ],
    },
    {
      day: 'Day 2 — Pull & Back Width',
      daySi: 'දින 2 — Pull සහ පිටුපස',
      exercises: [
        { name: pullups === '0' ? 'Negative / Assisted Pull-ups' : 'Pull-ups', defaultWeight: 'BW', targetNote: '4× max clean reps (dead hang)' },
        { name: 'Australian Pull-ups (Body Rows)', defaultWeight: 'BW', targetNote: '4×10–15 chest to bar' },
        { name: 'Chin-ups (Underhand)', defaultWeight: 'BW', targetNote: '3×5–10 biceps + lats' },
        { name: 'Dead Hang (Grip & Shoulders)', defaultWeight: 'BW (sec)', targetNote: '3×30–45s' },
        { name: 'Hollow Body Hold', defaultWeight: 'BW (sec)', targetNote: '3×30–45s tight core' },
      ],
    },
    {
      day: 'Day 3 — Athletic Legs & Core',
      daySi: 'දින 3 — කකුල් සහ Core',
      exercises: [
        { name: 'Bulgarian Split Squats', defaultWeight: 'BW', targetNote: '4×10–12 each leg' },
        { name: 'Jump Squats / Tempo Squats', defaultWeight: 'BW', targetNote: '3×15 explosive' },
        { name: 'Glute Bridges (Single Leg)', defaultWeight: 'BW', targetNote: '3×12 each side' },
        { name: 'Single-Leg Calf Raises', defaultWeight: 'BW', targetNote: '3×15 each leg' },
        { name: 'Hanging Knee / Leg Raises', defaultWeight: 'BW', targetNote: '4×10–15 zero swing' },
      ],
    },
  ];

  const HYBRID_DAYS = [
    {
      day: 'Day 1 — Upper Push (Gym + Calisthenics)',
      daySi: 'දින 1 — Upper Push (Gym + Calisthenics)',
      exercises: [
        { name: 'Bench Press', defaultWeight: '25kg', targetNote: '4×6–10 progressive overload' },
        { name: 'Bodyweight / Assisted Dips', defaultWeight: 'BW', targetNote: '3×8–12 lower chest & triceps' },
        { name: 'Push-ups', defaultWeight: 'BW', targetNote: '3× max clean lockout' },
        { name: 'Lateral Dumbbell Raise', defaultWeight: '2×2.5kg', targetNote: '4×12 strict side delts' },
        { name: 'Tricep Extension', defaultWeight: '2×2kg', targetNote: '3×10–12' },
      ],
    },
    {
      day: 'Day 2 — Upper Pull & Arms',
      daySi: 'දින 2 — Upper Pull සහ අත්',
      exercises: [
        { name: pullups === '0' ? 'Cable / Assisted Pull-ups' : 'Pull-ups', defaultWeight: 'BW / Assist', targetNote: '4×5–10 full range' },
        { name: 'Australian Pull-ups', defaultWeight: 'BW', targetNote: '3×10–15 mid-back thickness' },
        { name: 'Seated Row / Dumbbell Row', defaultWeight: '15kg', targetNote: '3×10–12 squeeze lats' },
        { name: 'Bicep Curls', defaultWeight: '10kg', targetNote: '3×8–12 strict form' },
        { name: 'Dead Hang + Scapula Pulls', defaultWeight: 'BW', targetNote: '3×30s' },
      ],
    },
    {
      day: 'Day 3 — Legs & Core',
      daySi: 'දින 3 — කකුල් සහ Core',
      exercises: [
        { name: 'Squats (Barbell / Goblet)', defaultWeight: '25kg', targetNote: '4×8–12' },
        { name: 'Romanian Deadlift / Hip Hinge', defaultWeight: '25kg', targetNote: '3×10' },
        { name: 'Bulgarian Split Squats', defaultWeight: 'BW', targetNote: '3×10 each leg' },
        { name: 'Hanging Leg Raises', defaultWeight: 'BW', targetNote: '3×10–15' },
        { name: 'Plank Hold', defaultWeight: 'BW (sec)', targetNote: '3×45–60s' },
      ],
    },
  ];

  const baseSplit =
    style === 'gym' ? GYM_DAYS : style === 'calisthenics' ? CALI_DAYS : HYBRID_DAYS;

  const extraDay4 = {
    day: 'Day 4 — Shoulders, Arms & Weak-Point Focus',
    daySi: 'දින 4 — උරහිස්, අත් සහ දුර්වල අංශ පුහුණුව',
    exercises: [
      { name: 'Lateral Dumbbell Raise', defaultWeight: '2×2.5kg', targetNote: '4×12–15 builds V-taper width' },
      { name: 'Incline Push-ups / Incline Press', defaultWeight: style === 'calisthenics' ? 'BW' : '15kg', targetNote: '3×10–12' },
      { name: 'Chin-ups / Bicep Curls', defaultWeight: style === 'calisthenics' ? 'BW' : '10kg', targetNote: '3×8–12' },
      { name: 'Dips / Tricep Extension', defaultWeight: 'BW', targetNote: '3×10–12' },
      { name: 'Hollow Body / Leg Raises', defaultWeight: 'BW', targetNote: '3×12–15' },
    ],
  };

  const extraDay5 = {
    day: 'Day 5 — Full Upper Conditioning + Skills',
    daySi: 'දින 5 — Full Upper + Skills',
    exercises: [
      { name: 'Pull-ups / Assisted Pull-ups', defaultWeight: 'BW', targetNote: '3× clean sets' },
      { name: 'Push-ups / Dips', defaultWeight: 'BW', targetNote: '3× clean sets' },
      { name: 'Australian Pull-ups', defaultWeight: 'BW', targetNote: '3×12' },
      { name: 'Frog Stand / Planche Lean', defaultWeight: 'BW (sec)', targetNote: '4×15–20s' },
      { name: 'Lunges + Plank Finisher', defaultWeight: 'BW', targetNote: '3 rounds' },
    ],
  };

  const days = [...baseSplit];
  if (daysPerWeek >= 4) days.push(extraDay4);
  if (daysPerWeek >= 5) days.push(extraDay5);

  // Deduplicated quick-logger template from the user's personalized plan
  const templateMap = new Map();
  days.forEach((d) => {
    d.exercises.forEach((ex) => {
      if (!templateMap.has(ex.name)) {
        templateMap.set(ex.name, ex);
      }
    });
  });

  const si = lang === 'si';
  const styleLabel =
    style === 'gym'
      ? 'Gym'
      : style === 'calisthenics'
      ? 'Calisthenics'
      : si
      ? 'Gym + Calisthenics (Hybrid)'
      : 'Hybrid (Gym + Calisthenics)';

  const goalLabel =
    goal === 'fatloss'
      ? si
        ? 'මේදය අඩු කර හැඩ ගැන්වීම'
        : 'Fat Loss & Definition'
      : goal === 'strength'
      ? si
        ? 'ශක්තිය සහ Skills'
        : 'Strength & Skills'
      : goal === 'athletic'
      ? si
        ? 'සමබර මලල ක්‍රීඩා ඇඟ'
        : 'Athletic All-Round'
      : si
      ? 'පිරිසිදු මාංශ පේශි වර්ධනය'
      : 'Lean Muscle Gain';

  return {
    plan: {
      style,
      styleLabel,
      goal,
      goalLabel,
      daysPerWeek,
      weakPoints,
      days,
      templateExercises: Array.from(templateMap.values()),
      createdAt: new Date().toISOString(),
    },
    initialSnapshot: {
      id: `body-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      label: bodyPhotoResult ? 'Body Scan Baseline' : 'Starting Assessment',
      scores: baseScores,
      overall: computeOverallBody(baseScores),
      vTaperRatio: bodyPhotoResult?.vTaperRatio || null,
      thumbnailDataUrl: bodyPhotoResult?.thumbnailDataUrl || null,
    },
  };
}

/**
 * Parse the highest numeric weight value from strings like "30kg", "30kg / 25kg", "2x2.5kg", "15 kg".
 */
export function parseMaxWeightKg(weightStr) {
  const str = String(weightStr || '').toLowerCase();
  if (!str || str === 'bw' || str.includes('assist') || str.includes('cable') || str.includes('sec')) {
    return 0;
  }
  const matches = str.match(/(\d+(?:\.\d+)?)/g);
  if (!matches) return 0;
  const nums = matches.map(Number).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;
  // Handle "2×2.5kg" -> 2.5 per hand or total 5kg consistently: multiply if "2x" pattern
  if (/2\s*[x×]\s*(\d+(?:\.\d+)?)/.test(str)) {
    const m = str.match(/2\s*[x×]\s*(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) * 2 : Math.max(...nums);
  }
  return Math.max(...nums);
}

/**
 * Maps an exercise name to the primary & secondary body parts it grows.
 */
export function mapExerciseToMuscles(name) {
  const n = String(name || '').toLowerCase();
  if (/bench|chest|push-up|pushup|incline|fly|pec/.test(n)) {
    return { primary: 'chest', secondary: ['shoulders', 'arms'] };
  }
  if (/dip/.test(n)) {
    return { primary: 'chest', secondary: ['arms', 'shoulders'] };
  }
  if (/pull-up|pullup|chin-up|chinup|pulldown|row|australian|lat|dead hang|back/.test(n)) {
    return { primary: 'back', secondary: ['arms'] };
  }
  if (/lateral|shoulder|pike|overhead|ohp|delt|face pull|planche|frog|handstand/.test(n)) {
    return { primary: 'shoulders', secondary: ['arms', 'core'] };
  }
  if (/curl|tricep|bicep|arm|hammer|extension|pushdown/.test(n)) {
    return { primary: 'arms', secondary: [] };
  }
  if (/squat|lunge|deadlift|rdl|leg press|calf|glute|hamstring|quad/.test(n)) {
    return { primary: 'legs', secondary: ['core'] };
  }
  if (/plank|leg raise|hollow|crunch|ab|core|sit-up/.test(n)) {
    return { primary: 'core', secondary: [] };
  }
  return { primary: 'core', secondary: [] };
}

/**
 * Evaluates a newly logged workout against previous sessions:
 * 1) Finds EVERY exercise PR (beat previous max weight OR beat previous total reps)
 * 2) Computes exact body-part growth (+0.1 to +0.5) & detects Rank Ups
 * 3) Returns annotated exercises (with prInfo attached!), growth map, rankUps, and new body snapshot.
 */
export function evaluateWorkoutAndGrowth(newSession, previousSessions, currentBodyScores) {
  const prevBestByName = {};
  (previousSessions || []).forEach((sess) => {
    (sess.exercises || []).forEach((ex) => {
      const key = ex.name.trim().toLowerCase();
      const w = parseMaxWeightKg(ex.weight);
      const r = Number(ex.totalReps) || 0;
      if (!prevBestByName[key]) {
        prevBestByName[key] = { maxWeight: w, maxReps: r, rawWeight: ex.weight };
      } else {
        if (w > prevBestByName[key].maxWeight) {
          prevBestByName[key].maxWeight = w;
          prevBestByName[key].rawWeight = ex.weight;
        }
        if (r > prevBestByName[key].maxReps) {
          prevBestByName[key].maxReps = r;
        }
      }
    });
  });

  const prs = [];
  const rawGrowth = { chest: 0, back: 0, shoulders: 0, arms: 0, core: 0, legs: 0 };

  const annotatedExercises = (newSession.exercises || []).map((ex) => {
    const key = ex.name.trim().toLowerCase();
    const prev = prevBestByName[key];
    const curW = parseMaxWeightKg(ex.weight);
    const curR = Number(ex.totalReps) || 0;

    let pr = null;
    if (prev) {
      const weightDiff = round1(curW - prev.maxWeight);
      const repsDiff = curR - prev.maxReps;
      if (curW > 0 && weightDiff > 0) {
        pr = {
          type: 'weight',
          exercise: ex.name,
          diffLabel: `+${weightDiff}kg`,
          newVal: ex.weight,
          repsDiff: repsDiff > 0 ? repsDiff : 0,
        };
      } else if (repsDiff > 0) {
        pr = {
          type: 'reps',
          exercise: ex.name,
          diffLabel: `+${repsDiff} reps`,
          newVal: `${curR} reps`,
          repsDiff,
        };
      }
    }

    if (pr) prs.push(pr);

    // Muscle growth stimulation
    const { primary, secondary } = mapExerciseToMuscles(ex.name);
    const stimulus = clamp(0.08 + curR * 0.004 + (pr ? 0.09 : 0), 0.08, 0.28);
    rawGrowth[primary] = (rawGrowth[primary] || 0) + stimulus;
    secondary.forEach((sec) => {
      rawGrowth[sec] = (rawGrowth[sec] || 0) + stimulus * 0.35;
    });

    return pr ? { ...ex, pr } : ex;
  });

  const base = currentBodyScores || {
    chest: 5.0,
    back: 5.0,
    shoulders: 5.0,
    arms: 5.0,
    core: 5.0,
    legs: 5.0,
  };

  const nextScores = { ...base };
  const growthByPart = {};
  const rankUps = [];

  BODY_PARTS.forEach((bp) => {
    const gain = round1(clamp(rawGrowth[bp.key] || 0, 0, 0.5));
    if (gain >= 0.1) {
      const oldScore = Number(base[bp.key]) || 4.0;
      const newScore = round1(clamp(oldScore + gain, 3.0, 9.9));
      const actualGain = round1(newScore - oldScore);
      if (actualGain > 0) {
        nextScores[bp.key] = newScore;
        growthByPart[bp.key] = actualGain;
        const oldRank = getBodyRank(oldScore);
        const newRank = getBodyRank(newScore);
        if (newRank.index > oldRank.index) {
          rankUps.push({
            part: bp.key,
            fromRank: oldRank.name,
            toRank: newRank.name,
            color: newRank.color,
          });
        }
      }
    }
  });

  const oldOverall = computeOverallBody(base);
  const newOverall = computeOverallBody(nextScores);
  const overallGain = round1(newOverall - oldOverall);

  const newBodySnapshot = {
    id: `body-${Date.now()}`,
    date: newSession.date,
    label: newSession.title,
    scores: nextScores,
    overall: newOverall,
    growthByPart,
  };

  return {
    annotatedSession: {
      ...newSession,
      exercises: annotatedExercises,
      prs,
      growthByPart,
      overallGain,
      rankUps,
    },
    prs,
    growthByPart,
    overallGain,
    rankUps,
    newBodySnapshot,
  };
}

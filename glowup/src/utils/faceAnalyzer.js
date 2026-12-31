let faceapiMod = null;
let modelsReady = false;
let loadingPromise = null;

async function getFaceApi() {
  if (!faceapiMod) {
    faceapiMod = await import('@vladmandic/face-api');
  }
  return faceapiMod;
}

export async function ensureFaceModels() {
  if (modelsReady) return true;
  if (!loadingPromise) {
    loadingPromise = (async () => {
      const faceapi = await getFaceApi();
      if (faceapi.tf) {
        try {
          await faceapi.tf.ready();
          if (!faceapi.tf.getBackend()) {
            await faceapi.tf.setBackend('webgl').catch(() => faceapi.tf.setBackend('cpu'));
            await faceapi.tf.ready();
          }
        } catch {
          try {
            await faceapi.tf.setBackend('cpu');
            await faceapi.tf.ready();
          } catch {
            // let default backend proceed
          }
        }
      }
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      ]);
      modelsReady = true;
      return true;
    })();
  }
  return loadingPromise;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function meanPt(pts) {
  const sum = pts.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

/**
 * Sample an RGB patch cleanly from ImageData without any light-skin bias:
 * measures relative texture smoothness, specular glare (oily shine),
 * and local contrast rather than raw skin lightness.
 */
function samplePatch(ctx, cx, cy, halfW, halfH, imgW, imgH) {
  const x0 = clamp(Math.floor(cx - halfW), 0, imgW - 2);
  const y0 = clamp(Math.floor(cy - halfH), 0, imgH - 2);
  const w = clamp(Math.floor(halfW * 2), 2, imgW - x0);
  const h = clamp(Math.floor(halfH * 2), 2, imgH - y0);
  const data = ctx.getImageData(x0, y0, w, h).data;

  let count = 0;
  let lumSum = 0;
  let lumSqSum = 0;
  let satSum = 0;
  let specularCount = 0;
  let edgeSum = 0;

  const lums = new Float32Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lums[p] = lum;
    lumSum += lum;
    lumSqSum += lum * lum;
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    satSum += sat;
    // Specular highlight / greasy reflection: high brightness + low saturation
    if (lum > 205 && sat < 0.18) specularCount++;
    count++;
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx = Math.abs(lums[idx + 1] - lums[idx - 1]);
      const gy = Math.abs(lums[idx + w] - lums[idx - w]);
      edgeSum += gx + gy;
    }
  }

  const meanLum = lumSum / Math.max(1, count);
  const variance = Math.max(0, lumSqSum / Math.max(1, count) - meanLum * meanLum);
  const stdLum = Math.sqrt(variance);
  const meanSat = satSum / Math.max(1, count);
  const specularRatio = specularCount / Math.max(1, count);
  const edgeStrength = edgeSum / Math.max(1, (w - 2) * (h - 2));

  return { meanLum, stdLum, meanSat, specularRatio, edgeStrength };
}

/**
 * Draw futuristic dark-luxury biometric overlay onto the scanned canvas.
 */
function drawBiometricMesh(canvas, pts, box) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const scale = Math.max(1, Math.min(w, h) / 520);

  // Subtle corner frame around face box
  const pad = box.width * 0.12;
  const bx = Math.max(8, box.x - pad);
  const by = Math.max(8, box.y - pad * 1.6);
  const bw = Math.min(w - bx - 8, box.width + pad * 2);
  const bh = Math.min(h - by - 8, box.height + pad * 2.1);
  const cLen = Math.min(bw, bh) * 0.14;

  ctx.save();
  ctx.strokeStyle = 'rgba(214, 178, 110, 0.85)';
  ctx.lineWidth = 2 * scale;
  // 4 targeting brackets
  const corners = [
    [bx, by, 1, 1],
    [bx + bw, by, -1, 1],
    [bx, by + bh, 1, -1],
    [bx + bw, by + bh, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * cLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * cLen);
    ctx.stroke();
  }

  // Vertical symmetry axis (nose bridge through chin)
  const noseTop = pts[27];
  const chin = pts[8];
  ctx.setLineDash([4 * scale, 4 * scale]);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.1 * scale;
  ctx.beginPath();
  ctx.moveTo(noseTop.x, by);
  ctx.lineTo(chin.x, by + bh);
  ctx.stroke();
  ctx.setLineDash([]);

  // Contour polyline helper
  const strokePath = (indices, color, close = false, width = 1.5) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width * scale;
    indices.forEach((idx, i) => {
      const p = pts[idx];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    if (close) ctx.closePath();
    ctx.stroke();
  };

  // Jawline contour (0..16)
  strokePath([...Array(17).keys()], 'rgba(46, 230, 166, 0.88)', false, 1.8);
  // Eyebrows
  strokePath([17, 18, 19, 20, 21], 'rgba(214, 178, 110, 0.8)', false, 1.4);
  strokePath([22, 23, 24, 25, 26], 'rgba(214, 178, 110, 0.8)', false, 1.4);
  // Nose bridge & base
  strokePath([27, 28, 29, 30], 'rgba(56, 189, 248, 0.8)', false, 1.3);
  strokePath([31, 32, 33, 34, 35], 'rgba(56, 189, 248, 0.8)', false, 1.3);
  // Eyes
  strokePath([36, 37, 38, 39, 40, 41], 'rgba(46, 230, 166, 0.92)', true, 1.4);
  strokePath([42, 43, 44, 45, 46, 47], 'rgba(46, 230, 166, 0.92)', true, 1.4);
  // Outer lips
  strokePath([48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59], 'rgba(214, 178, 110, 0.85)', true, 1.4);

  // 68 precision landmark dots
  ctx.fillStyle = '#F8FAFC';
  for (let i = 0; i < pts.length; i++) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, 1.7 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Analyze an HTMLImageElement or HTMLCanvasElement with real 68-point facial
 * landmarks + local skin/eye/hair pixel sampling.
 */
export async function analyzeFaceImage(sourceEl) {
  await ensureFaceModels();
  const faceapi = await getFaceApi();

  // Draw normalized canvas (max 720px for fast Redmi 14C processing)
  const srcW = sourceEl.naturalWidth || sourceEl.videoWidth || sourceEl.width;
  const srcH = sourceEl.naturalHeight || sourceEl.videoHeight || sourceEl.height;
  const maxDim = 720;
  const ratio = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(160, Math.round(srcW * ratio));
  const h = Math.max(160, Math.round(srcH * ratio));

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  rawCtx.drawImage(sourceEl, 0, 0, w, h);

  // Pass 1: high-res front face detection
  let detection = await faceapi
    .detectSingleFace(
      rawCanvas,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.28 })
    )
    .withFaceLandmarks();

  // Pass 2: low-light / tighter selfie fallback (brightness-normalized copy)
  if (!detection) {
    const boostCanvas = document.createElement('canvas');
    boostCanvas.width = w;
    boostCanvas.height = h;
    const bCtx = boostCanvas.getContext('2d');
    bCtx.filter = 'brightness(1.22) contrast(1.12)';
    bCtx.drawImage(rawCanvas, 0, 0);
    detection = await faceapi
      .detectSingleFace(
        boostCanvas,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.18 })
      )
      .withFaceLandmarks();
  }

  if (!detection) {
    throw new Error(
      'No clear front face detected. Face the camera straight in even daylight, keep forehead & chin visible, and remove sunglasses.'
    );
  }

  const pts = detection.landmarks.positions;
  const box = detection.detection.box;

  // Core anatomical reference distances
  const faceW = Math.max(1, dist(pts[0], pts[16]));
  const jawAngleW = dist(pts[4], pts[12]);
  const midX = (pts[27].x + pts[30].x + pts[8].x) / 3;

  // 1. SYMMETRY (mirror balance across facial midline)
  const pairs = [
    [0, 16], [2, 14], [4, 12], [6, 10],
    [17, 26], [19, 24], [36, 45], [39, 42],
    [31, 35], [48, 54],
  ];
  let symErr = 0;
  for (const [li, ri] of pairs) {
    const ldx = Math.abs(midX - pts[li].x);
    const rdx = Math.abs(pts[ri].x - midX);
    const dy = Math.abs(pts[li].y - pts[ri].y);
    symErr += (Math.abs(ldx - rdx) + dy * 0.75) / faceW;
  }
  const avgSymErr = symErr / pairs.length;
  // Normal faces have ~0.02–0.09 normalized mirror difference
  const symmetryScore = round1(clamp(9.2 - avgSymErr * 34, 5.4, 9.1));

  // 2. EYES (proportions, subtle positive tilt, symmetry + under-eye rest brightness)
  const leftEyeW = dist(pts[36], pts[39]);
  const rightEyeW = dist(pts[42], pts[45]);
  const avgEyeW = (leftEyeW + rightEyeW) / 2;
  const interEye = dist(pts[39], pts[42]);
  const eyeSpacingRatio = interEye / Math.max(1, avgEyeW); // ideal ~1.0–1.15
  const eyeSpacingScore = 8.4 - Math.abs(eyeSpacingRatio - 1.08) * 3.8;

  // Positive/neutral canthal tilt (outer corner slightly higher than inner)
  const leftTilt = (pts[39].y - pts[36].y) / Math.max(1, leftEyeW);
  const rightTilt = (pts[42].y - pts[45].y) / Math.max(1, rightEyeW);
  const tiltBonus = clamp(((leftTilt + rightTilt) / 2) * 5, -0.5, 0.7);

  // Under-eye darkness vs cheek midpoint (detects sleep deprivation / dark circles fairly across all skin tones!)
  const leftUnder = samplePatch(
    rawCtx,
    (pts[36].x + pts[39].x) / 2,
    pts[41].y + avgEyeW * 0.36,
    avgEyeW * 0.32,
    avgEyeW * 0.16,
    w,
    h
  );
  const rightUnder = samplePatch(
    rawCtx,
    (pts[42].x + pts[45].x) / 2,
    pts[46].y + avgEyeW * 0.36,
    avgEyeW * 0.32,
    avgEyeW * 0.16,
    w,
    h
  );
  const leftCheek = samplePatch(
    rawCtx,
    (pts[2].x + pts[31].x) / 2,
    (pts[29].y + pts[31].y) / 2,
    faceW * 0.08,
    faceW * 0.08,
    w,
    h
  );
  const rightCheek = samplePatch(
    rawCtx,
    (pts[14].x + pts[35].x) / 2,
    (pts[29].y + pts[35].y) / 2,
    faceW * 0.08,
    faceW * 0.08,
    w,
    h
  );
  const cheekLum = (leftCheek.meanLum + rightCheek.meanLum) / 2;
  const underLum = (leftUnder.meanLum + rightUnder.meanLum) / 2;
  // Relative luminance drop under eyes (0.85+ = rested, <0.65 = heavy dark eye shadows)
  const restRatio = underLum / Math.max(15, cheekLum);
  const restAdj = clamp((restRatio - 0.8) * 5.2, -1.2, 0.7);
  const eyesScore = round1(clamp(eyeSpacingScore + tiltBonus + restAdj, 5.2, 9.1));

  // 3. NOSE (width-to-interocular balance, length harmony + T-zone oil glare check)
  const noseW = dist(pts[31], pts[35]);
  const noseLen = dist(pts[27], pts[33]);
  const faceH = dist(meanPt(pts.slice(19, 25)), pts[8]);
  const noseWidthRatio = noseW / Math.max(1, interEye); // ideal ~0.95–1.15
  const noseLenRatio = noseLen / Math.max(1, faceH); // ideal ~0.40–0.47
  const nosePatch = samplePatch(rawCtx, pts[30].x, pts[30].y, noseW * 0.25, noseW * 0.25, w, h);
  const noseGlarePenalty = clamp(nosePatch.specularRatio * 3.5, 0, 0.9);
  const noseScore = round1(
    clamp(
      8.5 - Math.abs(noseWidthRatio - 1.05) * 2.8 - Math.abs(noseLenRatio - 0.43) * 5.0 - noseGlarePenalty,
      5.5,
      9.0
    )
  );

  // 4. JAWLINE (bigonial ratio + edge sharpness along jaw contour)
  const jawRatio = jawAngleW / faceW; // ideal masculine ~0.72–0.84
  const jawShape = 8.3 - Math.abs(jawRatio - 0.77) * 6.0;
  const jawLeftEdge = samplePatch(rawCtx, pts[5].x, pts[5].y, faceW * 0.05, faceW * 0.05, w, h);
  const jawRightEdge = samplePatch(rawCtx, pts[11].x, pts[11].y, faceW * 0.05, faceW * 0.05, w, h);
  const jawDefinition = clamp(((jawLeftEdge.edgeStrength + jawRightEdge.edgeStrength) / 2 - 14) * 0.03, -0.7, 0.7);
  const jawlineScore = round1(clamp(jawShape + jawDefinition, 5.4, 9.0));

  // 5. CHEEKS & SKIN (texture evenness + matte oil control — skin-tone neutral!)
  const avgCheekStd = (leftCheek.stdLum + rightCheek.stdLum) / 2;
  const avgCheekGlare = (leftCheek.specularRatio + rightCheek.specularRatio) / 2;
  const foreheadPatch = samplePatch(
    rawCtx,
    pts[27].x,
    Math.max(10, pts[27].y - faceH * 0.26),
    faceW * 0.14,
    faceW * 0.06,
    w,
    h
  );
  const oilPenalty = clamp((avgCheekGlare + foreheadPatch.specularRatio) * 3.8, 0, 1.3);
  const texturePenalty = clamp((avgCheekStd - 12) * 0.065, 0, 1.4);
  const cheeksScore = round1(clamp(8.3 - oilPenalty - texturePenalty, 5.1, 8.9));

  // 6. LIPS (width proportion, upper/lower ratio, hydration saturation)
  const mouthW = dist(pts[48], pts[54]);
  const upperLipH = dist(pts[51], pts[62]);
  const lowerLipH = dist(pts[66], pts[57]);
  const lipRatio = lowerLipH / Math.max(1, upperLipH); // ideal ~1.25–1.65
  const mouthToNose = mouthW / Math.max(1, noseW); // ideal ~1.35–1.65
  const lipPatch = samplePatch(rawCtx, pts[57].x, (pts[66].y + pts[57].y) / 2, mouthW * 0.22, Math.max(3, lowerLipH * 0.45), w, h);
  const hydrationBonus = clamp((lipPatch.meanSat - 0.18) * 2.2, -0.5, 0.5);
  const lipsScore = round1(
    clamp(8.2 - Math.abs(lipRatio - 1.42) * 1.4 - Math.abs(mouthToNose - 1.48) * 1.6 + hydrationBonus, 5.4, 8.9)
  );

  // 7. HAIR (framing balance above brows + side puffiness check)
  const topHairY = Math.max(12, pts[27].y - faceH * 0.52);
  const hairTopPatch = samplePatch(rawCtx, pts[27].x, topHairY, faceW * 0.28, faceH * 0.12, w, h);
  const leftSidePatch = samplePatch(rawCtx, Math.max(8, pts[0].x - faceW * 0.14), pts[19].y, faceW * 0.09, faceH * 0.12, w, h);
  const rightSidePatch = samplePatch(rawCtx, Math.min(w - 10, pts[16].x + faceW * 0.14), pts[24].y, faceW * 0.09, faceH * 0.12, w, h);
  // Check if hair has crisp defined texture vs flat/puffy side overhang
  const curlDefinition = clamp((hairTopPatch.edgeStrength - 18) * 0.028, -0.6, 0.7);
  const sideDarkRatio = ((leftSidePatch.meanLum < 75 ? 1 : 0) + (rightSidePatch.meanLum < 75 ? 1 : 0)) * 0.35;
  const hairScore = round1(clamp(7.4 + curlDefinition - sideDarkRatio, 5.4, 8.9));

  const scores = {
    eyes: eyesScore,
    jawline: jawlineScore,
    hair: hairScore,
    cheeks: cheeksScore,
    nose: noseScore,
    lips: lipsScore,
    symmetry: symmetryScore,
  };

  // Weighted overall score
  const overall = round1(
    scores.eyes * 0.19 +
      scores.jawline * 0.19 +
      scores.hair * 0.16 +
      scores.cheeks * 0.14 +
      scores.symmetry * 0.12 +
      scores.nose * 0.11 +
      scores.lips * 0.09
  );

  // Realistic achievable potential (controllable grooming/sleep/posture/skin upside — honest, never fake 10.0)
  const potentialScores = {
    eyes: round1(clamp(scores.eyes + 1.4, 7.6, 9.1)),
    jawline: round1(clamp(scores.jawline + 1.3, 7.6, 9.0)),
    hair: round1(clamp(scores.hair + 1.9, 8.0, 9.2)),
    cheeks: round1(clamp(scores.cheeks + 1.7, 7.7, 8.9)),
    nose: round1(clamp(scores.nose + 0.7, 7.7, 8.9)),
    lips: round1(clamp(scores.lips + 1.3, 7.6, 8.8)),
    symmetry: round1(clamp(scores.symmetry + 0.7, 7.8, 9.0)),
  };
  const potential = round1(clamp(overall + clamp(8.8 - overall, 0.9, 1.9), overall + 0.7, 9.1));

  // Generate personalized, actionable insights based on actual measured blockers
  const insights = [];
  if (restRatio < 0.82) {
    insights.push(
      `Under-eye brightness dropped vs cheeks (${Math.round(restRatio * 100)}%) — classic sleep debt shadow. Locking 7+ hrs sleep & cold splash will lift Eyes fast.`
    );
  } else {
    insights.push('Under-eye rest contrast looks solid — keep protecting your bedtime & morning 10s×3 cold splash.');
  }
  if (oilPenalty > 0.35 || noseGlarePenalty > 0.25) {
    insights.push('Detected surface glare on T-zone/cheeks — stay strict on PM gel cleansing, midday dry tissue blot, and ≤3 sugar spoons/day.');
  } else {
    insights.push('Skin finish looks relatively balanced and matte — keep pillowcases fresh and build up to matte SPF.');
  }
  if (sideDarkRatio > 0.2) {
    insights.push('Side hair silhouette shows width around ears — a clean mid-low taper with squared top curls unlocks your fastest +0.8 framing jump.');
  } else {
    insights.push('Hair framing is clean around the sides — keep using wet curl scrunch and zero dry-combing.');
  }
  if (scores.jawline < 7.5) {
    insights.push('Jaw definition can jump quickly with a flat/rounded 3–4mm goatee edge, 3.0L water debloat, and 1-min daily wall posture.');
  }

  // Render biometric mesh overlay onto a copy canvas for display
  const overlayCanvas = document.createElement('canvas');
  overlayCanvas.width = w;
  overlayCanvas.height = h;
  const ovCtx = overlayCanvas.getContext('2d');
  ovCtx.drawImage(rawCanvas, 0, 0);
  drawBiometricMesh(overlayCanvas, pts, box);

  // Create compact JPEG thumbnail for localStorage scan history (keeps storage lightweight)
  const thumbCanvas = document.createElement('canvas');
  const thumbRatio = Math.min(1, 260 / Math.max(w, h));
  thumbCanvas.width = Math.round(w * thumbRatio);
  thumbCanvas.height = Math.round(h * thumbRatio);
  thumbCanvas.getContext('2d').drawImage(overlayCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);

  // Clean un-meshed face portrait thumbnail for the Main Hero card
  const portraitCanvas = document.createElement('canvas');
  const pPadX = box.width * 0.35;
  const pPadTop = box.height * 0.55;
  const pPadBot = box.height * 0.25;
  const sx = clamp(box.x - pPadX, 0, w - 40);
  const sy = clamp(box.y - pPadTop, 0, h - 40);
  const sw = clamp(box.width + pPadX * 2, 40, w - sx);
  const sh = clamp(box.height + pPadTop + pPadBot, 40, h - sy);
  portraitCanvas.width = 240;
  portraitCanvas.height = 240;
  const pCtx = portraitCanvas.getContext('2d');
  // Center-crop square
  const side = Math.min(sw, sh);
  const cxCrop = sx + (sw - side) / 2;
  const cyCrop = sy + (sh - side) / 2;
  pCtx.drawImage(rawCanvas, cxCrop, cyCrop, side, side, 0, 0, 240, 240);

  // 8. FACE SHAPE DETECTION (real 68-landmark proportion math)
  const cheekboneW = dist(pts[1], pts[15]);
  const foreheadW = dist(pts[17], pts[26]) * 1.16;
  const estFaceLength = faceH * 1.32; // brow-to-chin expanded to hairline
  const lengthToWidth = estFaceLength / Math.max(1, cheekboneW);
  const jawToCheek = jawAngleW / Math.max(1, cheekboneW);
  const foreheadToCheek = foreheadW / Math.max(1, cheekboneW);
  const chinW = dist(pts[6], pts[10]) / Math.max(1, jawAngleW);

  let faceShape = 'oval';
  if (lengthToWidth > 1.54) {
    faceShape = 'oblong';
  } else if (lengthToWidth < 1.24 && jawToCheek > 0.77 && chinW > 0.56) {
    faceShape = 'square';
  } else if (lengthToWidth < 1.26 && chinW >= 0.5) {
    faceShape = 'round';
  } else if (cheekboneW > foreheadW * 1.04 && jawToCheek < 0.79 && chinW < 0.54) {
    faceShape = 'diamond';
  } else if (foreheadToCheek > 0.94 && jawToCheek < 0.75) {
    faceShape = 'heart';
  } else if (jawToCheek > 0.81) {
    faceShape = 'square';
  } else {
    faceShape = 'oval';
  }

  const avgJawEdge = (jawLeftEdge.edgeStrength + jawRightEdge.edgeStrength) / 2;

  return {
    overall,
    potential,
    faceShape,
    scores,
    potentialScores,
    insights,
    overlayDataUrl: overlayCanvas.toDataURL('image/jpeg', 0.86),
    thumbnailDataUrl: thumbCanvas.toDataURL('image/jpeg', 0.72),
    portraitDataUrl: portraitCanvas.toDataURL('image/jpeg', 0.78),
    metricsRaw: {
      restPercent: Math.round(restRatio * 100),
      jawToCheek: round1(jawRatio * 100),
      eyeSpacing: round1(eyeSpacingRatio),
      symmetryPct: Math.round(clamp(100 - avgSymErr * 320, 72, 98)),
      lengthToWidth: round1(lengthToWidth),
      oilLevel: oilPenalty > 0.45 ? 'high' : oilPenalty > 0.2 ? 'moderate' : 'matte',
      noseGlare: noseGlarePenalty > 0.25 ? 'shiny' : 'clean',
      textureLevel: texturePenalty > 0.6 ? 'uneven' : texturePenalty > 0.25 ? 'moderate' : 'smooth',
      sideHairBulk: sideDarkRatio > 0.2 ? 'wide' : 'tapered',
      curlClarity: curlDefinition < 0 ? 'low' : 'defined',
      jawSharpness: avgJawEdge < 14 ? 'soft' : 'sharp',
      lipHydration: hydrationBonus < 0 ? 'dry' : 'hydrated',
    },
  };
}

/**
 * Face Archetype / Tier Name based on current or potential score.
 */
export function getFaceArchetype(score, lang = 'en') {
  const s = Number(score) || 0;
  const si = lang === 'si';
  if (s >= 9.0) {
    return {
      name: 'True Adam',
      sub: si ? 'උපරිම මට්ටම' : 'Top 0.1% Peak',
      color: '#34D399',
    };
  }
  if (s >= 8.4) {
    return {
      name: 'Gigachad',
      sub: si ? 'අතිවිශිෂ්ට මට්ටම' : 'Elite Tier',
      color: '#34D399',
    };
  }
  if (s >= 7.7) {
    return {
      name: 'Chad',
      sub: si ? 'ඉහළ ආකර්ෂණීය මට්ටම' : 'Standout Tier',
      color: '#34D399',
    };
  }
  if (s >= 7.0) {
    return {
      name: 'Chadlite',
      sub: si ? 'ඉතා හොඳ මට්ටම' : 'Upper Attractive',
      color: '#60A5FA',
    };
  }
  if (s >= 6.3) {
    return {
      name: 'HTN',
      sub: si ? 'ඉහළ සාමාන්‍ය (High-Tier)' : 'High-Tier Normie',
      color: '#E5A95E',
    };
  }
  if (s >= 5.5) {
    return {
      name: 'MTN',
      sub: si ? 'මධ්‍යම මට්ටම (Mid-Tier)' : 'Mid-Tier Normie',
      color: '#A1A1AA',
    };
  }
  return {
    name: 'LTN / Rising',
    sub: si ? 'ආරම්භක — විශාල දියුණුවක් කළ හැක' : 'Starter — Huge Upside',
    color: '#A1A1AA',
  };
}

/**
 * Tailored hairstyle recommendations for each detected face shape (EN & SI).
 */
export function getHairstyleGuide(faceShape = 'oval', lang = 'en') {
  const key = ['oval', 'square', 'diamond', 'oblong', 'round', 'heart'].includes(faceShape)
    ? faceShape
    : 'oval';
  const si = lang === 'si';

  const DB = {
    oval: {
      label: si ? 'ඕවල් මුහුණ (Oval)' : 'Oval',
      summary: si
        ? 'සමබර මුහුණු හැඩයක් — බොහෝ කොණ්ඩා විලාසිතා හොඳින් ගැලපේ.'
        : 'Balanced proportions — almost every modern haircut works cleanly.',
      styles: si
        ? [
            { name: 'Mid-Low Taper + උඩට Textured Curls / Waves', why: 'දෙපැත්ත පිරිසිදුව තබා සමබර හැඩය මතු කරයි.' },
            { name: 'Textured French Crop', why: 'පහසු නඩත්තුවක් සහ තියුණු මුහුණු රාමුවක් ලබා දෙයි.' },
            { name: 'Classic Side Part / Slick Back', why: 'කාර්යාලයට සහ සාදවලට ඉතා පිළිවෙල පෙනුමක්.' },
          ]
        : [
            { name: 'Mid-Low Taper with Textured Top', why: 'Keeps sides clean while showing off balanced proportions.' },
            { name: 'Textured French Crop', why: 'Low-maintenance daily style that sharpens the brow and jaw.' },
            { name: 'Classic Tapered Side Part', why: 'Clean old-money look for office and evenings.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "දෙපැත්ත clean mid-low taper කරලා උඩ ස්වාභාවික texture/කැරලි තියන්න."'
        : 'Ask barber: "Clean mid-low taper on sides and back, keep natural texture and length on top."',
      avoid: si
        ? 'නළල සම්පූර්ණයෙන් වසන ඝන පැතලි කොණ්ඩා විලාසිතා.'
        : 'Heavy flat bangs that hide your natural symmetry.',
    },
    square: {
      label: si ? 'හතරැස් මුහුණ (Square)' : 'Square',
      summary: si
        ? 'ශක්තිමත් පළල් හනු රේඛාවක් — තියුණු කෙටි හෝ textured විලාසිතා ඉතා හොඳයි.'
        : 'Strong wide jaw and sharp angles — crisp fades and textured tops look elite.',
      styles: si
        ? [
            { name: 'Textured Quiff + Low/Mid Fade', why: 'උස එකතු කර හනු රේඛාව තවත් තියුණු කරයි.' },
            { name: 'Short Tapered Curls / Crop', why: 'දෙපැත්තේ අමතර පළල අඩු කර පිරිසිදු හැඩයක් දෙයි.' },
            { name: 'Crew Cut / Clean Buzz Fade', why: 'ශක්තිමත් හනු හැඩය කෙළින්ම ඉස්මතු කරයි.' },
          ]
        : [
            { name: 'Textured Quiff with Low Fade', why: 'Adds slight height and highlights your sharp jawline.' },
            { name: 'Short Tapered Crop / Curls', why: 'Removes side bulk while keeping a masculine squared silhouette.' },
            { name: 'Clean Crew Cut / Buzz Fade', why: 'Square faces are the #1 face shape that pulls off short cuts.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "දෙපැත්ත කෙටි low-mid fade කරලා උඩ ටිකක් උසට texture කරන්න."'
        : 'Ask barber: "Low-to-mid fade tight on sides, leave textured length on top with natural hairline."',
      avoid: si
        ? 'කන් දෙපැත්ත පිම්බුණු පළල් කොණ්ඩා කැපුම්.'
        : 'Heavy puffy side volume that widens the head.',
    },
    diamond: {
      label: si ? 'දියමන්ති හැඩැති මුහුණ (Diamond)' : 'Diamond',
      summary: si
        ? 'කම්මුල් ඇට පළල්ව නළල හා නිකට සිහින් — උඩ සහ නළලට volume දෙන විලාසිතා සුපිරියි.'
        : 'Prominent cheekbones with narrower forehead and chin — textured tops and soft tapers balance it best.',
      styles: si
        ? [
            { name: 'Squared Curly Top + Mid-Low Taper', why: 'නළල පළල්ව පෙන්වා කම්මුල් ඇට සමඟ සමබර කරයි.' },
            { name: 'Messy Textured Fringe', why: 'නළලට සහ හිස උඩට volume දී තියුණු පෙනුමක් ලබා දෙයි.' },
            { name: 'Medium Layered Flow (Scissor Taper)', why: 'දෙපැත්ත තදින් කපන්නේ නැතිව ස්වාභාවික සමබරතාව රකී.' },
          ]
        : [
            { name: 'Squared Curly / Wavy Top + Mid-Low Taper', why: 'Adds upper width to balance sharp cheekbones cleanly.' },
            { name: 'Messy Textured Fringe', why: 'Frames the forehead and amplifies eye + cheekbone focus.' },
            { name: 'Medium Scissor-Tapered Flow', why: 'Avoids overly bare sides while keeping edges neat.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "High skin fade එපා — mid-low taper කරලා උඩ හතරැස් හැඩයට කැරලි/texture තියන්න."'
        : 'Ask barber: "No high skin fade — keep a clean mid-low taper behind ears, square textured volume on top."',
      avoid: si
        ? 'ඉතා ඉහළ high skin fade (කම්මුල් ඇට අධිකව පළල් ලෙස පෙනේ).'
        : 'Tight high skin fades that make cheekbones stick out too sharply.',
    },
    oblong: {
      label: si ? 'දිගටි මුහුණ (Oblong / Rectangle)' : 'Oblong',
      summary: si
        ? 'මුහුණ දිගටි හැඩයක් — නළල වසන fringe සහ දෙපැත්තේ ස්වාභාවික පළල වඩා හොඳයි.'
        : 'Longer vertical face — styles with a textured fringe and natural side fullness balance proportions.',
      styles: si
        ? [
            { name: 'Textured Fringe / Curtain Bangs', why: 'නළල ටිකක් ආවරණය කර මුහුණේ දිග සමබර කරයි.' },
            { name: 'Layered Side Sweep + Scissor Taper', why: 'දෙපැත්තේ ස්වාභාවික පළල තබා මුහුණ පළල්ව පෙන්වයි.' },
            { name: 'Medium Wavy / Curly Crop', why: 'උඩ අධික උස නැතිව පිරිසිදු හැඩයක් ලබා දෙයි.' },
          ]
        : [
            { name: 'Textured Fringe / Curtain Flow', why: 'Shortens vertical appearance by framing the forehead.' },
            { name: 'Layered Side Sweep with Scissor Sides', why: 'Keeps slight side fullness so the face doesn’t look narrow.' },
            { name: 'Medium Low-Volume Crop', why: 'Clean modern look without adding vertical height.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "දෙපැත්ත skin fade එපා, scissor taper කරලා ඉදිරිපසට textured fringe එකක් තියන්න."'
        : 'Ask barber: "Scissor taper on sides (keep light fullness), textured forward fringe on top, not too tall."',
      avoid: si
        ? 'ඉතා උස් pompadour + high skin fade (මුහුණ තවත් දිගු කර පෙන්වයි).'
        : 'Tall pompadours with tight high fades that elongate the face.',
    },
    round: {
      label: si ? 'වටකුරු මුහුණ (Round)' : 'Round',
      summary: si
        ? 'මෘදු වටකුරු දාර — උඩට උස සහ දෙපැත්ත කෙටි taper මගින් මුහුණ තියුණු කර පෙන්වයි.'
        : 'Softer curved lines — tighter sides and angular height on top create instant sharpness.',
      styles: si
        ? [
            { name: 'Tight Mid-High Taper + Angular Textured Top', why: 'මුහුණට කෙළින් කෝණ සහ උස ලබා දී හනුව තියුණු කරයි.' },
            { name: 'Textured Quiff / Spiky Crop', why: 'ඇස උඩට යොමු කර මුහුණ සිහින්ව පෙන්වයි.' },
            { name: 'Side-Parted Taper + Neat Short Stubble', why: 'වටකුරු හැඩය බිඳ පිරිමි හැඩය මතු කරයි.' },
          ]
        : [
            { name: 'Tight Mid-High Taper + Squared Top', why: 'Adds crisp angles and height to slim the cheeks visually.' },
            { name: 'Textured Quiff', why: 'Draws the eye upward and lengthens face proportions.' },
            { name: 'Hard-Line Taper with Short Stubble', why: 'Creates sharper contrast around the lower jaw.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "දෙපැත්ත කෙටි tight mid-high taper කරලා උඩට උස සහ කෝණාකාර හැඩයක් දෙන්න."'
        : 'Ask barber: "Tight mid-high taper on sides, keep height and squared-off corners on top."',
      avoid: si
        ? 'වටකුරු mushroom හැඩයේ කොණ්ඩා සහ පැතලි දෙපැත්ත.'
        : 'Wide rounded sides or flat bowl-style cuts.',
    },
    heart: {
      label: si ? 'හෘද හැඩැති මුහුණ (Heart)' : 'Heart',
      summary: si
        ? 'නළල පළල්ව නිකට සිහින් — මධ්‍යම දිග textured විලාසිතා සහ සැහැල්ලු රැවුල හොඳින් ගැලපේ.'
        : 'Wider forehead tapering to a sharper chin — mid-length textured styles balance the upper and lower third.',
      styles: si
        ? [
            { name: 'Mid-Length Textured Fringe', why: 'පළල් නළල මෘදු කර ඇස් වෙත අවධානය ගනී.' },
            { name: 'Messy Waves / Curls + Low Taper', why: 'ඉහළ පළල සමබර කර ස්වාභාවික හැඩයක් දෙයි.' },
            { name: 'Classic Taper + 3–4mm Rounded Goatee/Beard', why: 'නිකටට පළල එකතු කර මුහුණ සමබර කරයි.' },
          ]
        : [
            { name: 'Mid-Length Textured Fringe', why: 'Softens forehead width and brings focus to the eyes.' },
            { name: 'Messy Waves / Curls with Low Taper', why: 'Keeps balanced flow without exaggerating temple width.' },
            { name: 'Low Taper + Light Rounded Beard/Stubble', why: 'Adds balanced visual weight around the chin.' },
          ],
      barberTip: si
        ? 'බාබර්ට කියන්න: "Low taper කරලා නළලට වැටෙන මධ්‍යම දිග textured කැපුමක් දෙන්න."'
        : 'Ask barber: "Low taper on sides, keep medium textured length on top that falls slightly forward."',
      avoid: si
        ? 'ඉතා තදට පස්සට ඇද්ද high-tight කැපුම්.'
        : 'Ultra-tight slicked-back sides that make the forehead look wider.',
    },
  };

  return { key, ...DB[key] };
}

/**
 * On-device side-profile analyzer (jawline edge sharpness, posture verticality, nose bridge smoothness).
 * Works reliably on full 90-degree side profiles AND 3/4 profiles without rejecting valid side portraits.
 */
export async function analyzeSideProfileImage(sourceEl) {
  const maxDim = 560;
  const srcW = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width || 640;
  const srcH = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height || 640;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(64, Math.round(srcW * scale));
  const h = Math.max(64, Math.round(srcH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sourceEl, 0, 0, w, h);

  // Clean square portrait crop for side-profile display
  const sideSize = Math.min(w, h);
  const cropX = Math.round((w - sideSize) / 2);
  const cropY = Math.round(Math.max(0, (h - sideSize) * 0.25));

  const sidePortrait = document.createElement('canvas');
  sidePortrait.width = 240;
  sidePortrait.height = 240;
  sidePortrait
    .getContext('2d')
    .drawImage(work, cropX, cropY, sideSize, sideSize, 0, 0, 240, 240);

  // Measure real luminance gradients across jaw/submental zone (mid-lower portrait) & profile nose zone (center)
  const imgData = ctx.getImageData(cropX, cropY, sideSize, sideSize).data;
  const lumaAt = (x, y) => {
    const cx = Math.max(0, Math.min(sideSize - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(sideSize - 1, Math.round(y)));
    const i = (cy * sideSize + cx) * 4;
    return 0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2];
  };

  // Lower jaw / submental edge band (y: 52%..76%, x: 24%..76%)
  let jawGradSum = 0;
  let jawCount = 0;
  for (let y = Math.round(sideSize * 0.52); y < Math.round(sideSize * 0.76); y += 2) {
    for (let x = Math.round(sideSize * 0.24); x < Math.round(sideSize * 0.76); x += 2) {
      const gx = Math.abs(lumaAt(x + 2, y) - lumaAt(x - 2, y));
      const gy = Math.abs(lumaAt(x, y + 2) - lumaAt(x, y - 2));
      jawGradSum += Math.hypot(gx, gy);
      jawCount++;
    }
  }
  const avgJawEdge = jawGradSum / Math.max(1, jawCount);

  // Nose bridge & mid-profile band (y: 34%..54%, x: 28%..72%) — check glare & contrast clarity
  let glarePixels = 0;
  let noseCount = 0;
  let noseContrastSum = 0;
  for (let y = Math.round(sideSize * 0.34); y < Math.round(sideSize * 0.54); y += 2) {
    for (let x = Math.round(sideSize * 0.28); x < Math.round(sideSize * 0.72); x += 2) {
      const l = lumaAt(x, y);
      if (l > 228) glarePixels++;
      noseContrastSum += Math.abs(l - lumaAt(x + 2, y));
      noseCount++;
    }
  }
  const glareRatio = glarePixels / Math.max(1, noseCount);
  const noseEdge = noseContrastSum / Math.max(1, noseCount);

  // Neck & head posture band (compare horizontal centroid of upper head vs lower neck silhouette edge)
  const findEdgeCentroidX = (yStartFrac, yEndFrac) => {
    let weightedX = 0;
    let totalW = 0;
    for (let y = Math.round(sideSize * yStartFrac); y < Math.round(sideSize * yEndFrac); y += 3) {
      for (let x = Math.round(sideSize * 0.15); x < Math.round(sideSize * 0.85); x += 3) {
        const g = Math.abs(lumaAt(x + 3, y) - lumaAt(x - 3, y));
        if (g > 18) {
          weightedX += x * g;
          totalW += g;
        }
      }
    }
    return totalW > 0 ? weightedX / totalW : sideSize * 0.5;
  };

  const headCx = findEdgeCentroidX(0.2, 0.55);
  const neckCx = findEdgeCentroidX(0.68, 0.92);
  const postureOffset = Math.abs(headCx - neckCx) / Math.max(1, sideSize);

  const sideJawScore = round1(clamp(5.9 + (avgJawEdge - 10) * 0.11, 5.6, 8.7));
  const postureScore = round1(clamp(8.5 - postureOffset * 14, 5.8, 8.7));
  const sideNoseScore = round1(clamp(7.4 + (noseEdge > 8 ? 0.3 : 0) - glareRatio * 3.2, 6.0, 8.6));

  return {
    sidePortraitDataUrl: sidePortrait.toDataURL('image/jpeg', 0.8),
    sideJawScore,
    postureScore,
    sideNoseScore,
    sideMetrics: {
      sideJawSharpness: sideJawScore >= 7.3 ? 'sharp' : sideJawScore >= 6.5 ? 'moderate' : 'soft',
      posturePct: Math.round(clamp(100 - postureOffset * 160, 68, 97)),
      sideNoseGlare: glareRatio > 0.08 ? 'shiny' : 'matte',
    },
  };
}

/**
 * Merge Front 68-point analysis + Side profile analysis into a unified dual-angle scan result.
 */
export function mergeFrontAndSideAnalysis(frontResult, sideResult) {
  if (!sideResult) return frontResult;

  const mergedScores = {
    ...frontResult.scores,
    jawline: round1(clamp(frontResult.scores.jawline * 0.55 + sideResult.sideJawScore * 0.45, 4.8, 9.1)),
    nose: round1(clamp(frontResult.scores.nose * 0.55 + sideResult.sideNoseScore * 0.45, 5.2, 9.0)),
    symmetry: round1(clamp(frontResult.scores.symmetry * 0.8 + sideResult.postureScore * 0.2, 5.4, 9.1)),
  };

  const overall = round1(
    mergedScores.eyes * 0.2 +
      mergedScores.jawline * 0.2 +
      mergedScores.hair * 0.16 +
      mergedScores.cheeks * 0.16 +
      mergedScores.nose * 0.1 +
      mergedScores.lips * 0.08 +
      mergedScores.symmetry * 0.1
  );

  const potentialScores = {
    ...frontResult.potentialScores,
    jawline: round1(clamp(Math.max(frontResult.potentialScores.jawline, mergedScores.jawline + 1.0), 7.9, 9.2)),
  };

  const potential = round1(
    clamp(
      Object.values(potentialScores).reduce((a, b) => a + b, 0) / Object.keys(potentialScores).length,
      Math.max(overall + 0.8, 8.2),
      9.4
    )
  );

  const sideInsight =
    sideResult.sideMetrics.posturePct < 84
      ? `Side profile check: neck alignment ${sideResult.sideMetrics.posturePct}% & jaw edge ${sideResult.sideJawScore}/10 — 1-min daily wall posture + chin tuck immediately sharpens your side profile.`
      : `Side profile check: clean posture (${sideResult.sideMetrics.posturePct}%) & ${sideResult.sideMetrics.sideJawSharpness} jaw edge (${sideResult.sideJawScore}/10) verified from your side angle.`;

  return {
    ...frontResult,
    overall,
    potential,
    scores: mergedScores,
    potentialScores,
    hasSideProfile: true,
    sidePortraitDataUrl: sideResult.sidePortraitDataUrl,
    sideMetrics: sideResult.sideMetrics,
    insights: [sideInsight, ...(frontResult.insights || []).slice(0, 3)],
    metricsRaw: {
      ...frontResult.metricsRaw,
      posturePct: sideResult.sideMetrics.posturePct,
      sideJawScore: sideResult.sideJawScore,
    },
  };
}


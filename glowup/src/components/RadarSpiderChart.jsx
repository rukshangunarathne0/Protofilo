import React, { useState } from 'react';
import { METRIC_KEYS } from '../data/rukshanProfile';

export default function RadarSpiderChart({
  currentScores,
  previousScores = null,
  potentialScores = null,
  showPotential = false,
  compact = false,
}) {
  const [activeKey, setActiveKey] = useState(null);

  const size = compact ? 250 : 340;
  const cx = size / 2;
  const cy = size / 2;
  const radius = compact ? 84 : 118;
  const count = METRIC_KEYS.length;
  const rings = [2, 4, 6, 8, 10];

  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, value)) / 10) * radius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPolygonPoints = (scoreObj) =>
    METRIC_KEYS.map((m, idx) => {
      const p = getPoint(idx, scoreObj?.[m.key] ?? 5);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  const activeMetric = METRIC_KEYS.find((m) => m.key === activeKey);
  const currVal = activeMetric ? currentScores?.[activeMetric.key] : null;
  const prevVal = activeMetric && previousScores ? previousScores?.[activeMetric.key] : null;
  const potVal = activeMetric && potentialScores ? potentialScores?.[activeMetric.key] : null;
  const diff = currVal != null && prevVal != null ? +(currVal - prevVal).toFixed(1) : null;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-full flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className={`w-full ${compact ? 'max-w-[250px]' : 'max-w-[350px]'} h-auto select-none overflow-visible`}
          role="img"
          aria-label="Face ratings spider radar chart comparing this week versus last week"
        >
          <defs>
            <radialGradient id="apexCurrentGrad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#2EE6A6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#D6B26E" stopOpacity="0.16" />
            </radialGradient>
            <filter id="apexGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Concentric spider rings */}
          {rings.map((ringVal) => {
            const pts = METRIC_KEYS.map((_, idx) => {
              const p = getPoint(idx, ringVal);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ');
            return (
              <polygon
                key={ringVal}
                points={pts}
                fill="none"
                stroke={ringVal === 10 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.065)'}
                strokeWidth={ringVal === 10 ? 1.1 : 0.8}
              />
            );
          })}

          {/* Axis spokes + subtle numeric ticks */}
          {METRIC_KEYS.map((m, idx) => {
            const outer = getPoint(idx, 10);
            return (
              <line
                key={m.key}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={activeKey === m.key ? 'rgba(214,178,110,0.55)' : 'rgba(255,255,255,0.07)'}
                strokeWidth={activeKey === m.key ? 1.3 : 0.8}
              />
            );
          })}

          {!compact &&
            [4, 6, 8, 10].map((v) => {
              const p = getPoint(0, v);
              return (
                <text
                  key={v}
                  x={p.x + 4}
                  y={p.y + 3}
                  fill="rgba(148,163,184,0.45)"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {v}
                </text>
              );
            })}

          {/* Optional Potential Outer Envelope */}
          {showPotential && potentialScores && (
            <polygon
              points={toPolygonPoints(potentialScores)}
              fill="rgba(214, 178, 110, 0.05)"
              stroke="rgba(214, 178, 110, 0.65)"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
          )}

          {/* LAST WEEK LAYER — intentionally low-opacity muted color */}
          {previousScores && (
            <polygon
              points={toPolygonPoints(previousScores)}
              fill="rgba(148, 163, 184, 0.14)"
              stroke="rgba(148, 163, 184, 0.42)"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />
          )}

          {/* THIS WEEK LAYER — vibrant biometric fill + crisp glow */}
          <polygon
            points={toPolygonPoints(currentScores)}
            fill="url(#apexCurrentGrad)"
            stroke="#2EE6A6"
            strokeWidth="2.1"
            filter="url(#apexGlow)"
          />

          {/* Last week muted dots */}
          {previousScores &&
            METRIC_KEYS.map((m, idx) => {
              const p = getPoint(idx, previousScores[m.key] ?? 5);
              return (
                <circle
                  key={`prev-${m.key}`}
                  cx={p.x}
                  cy={p.y}
                  r={compact ? 2.2 : 2.8}
                  fill="rgba(148,163,184,0.55)"
                />
              );
            })}

          {/* This week interactive nodes + axis labels */}
          {METRIC_KEYS.map((m, idx) => {
            const val = currentScores?.[m.key] ?? 5;
            const p = getPoint(idx, val);
            const lbl = getPoint(idx, compact ? 12.1 : 12.0);
            const isAct = activeKey === m.key;
            const delta = previousScores ? +(val - (previousScores[m.key] ?? val)).toFixed(1) : null;

            return (
              <g
                key={m.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveKey(m.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey((prev) => (prev === m.key ? null : m.key))}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isAct ? 6 : compact ? 3.5 : 4.2}
                  fill={isAct ? '#D6B26E' : '#2EE6A6'}
                  stroke="#07090D"
                  strokeWidth="1.6"
                />
                <text
                  x={lbl.x}
                  y={lbl.y - (compact ? 0 : 3)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isAct ? '#F8E7C0' : '#CBD5E1'}
                  fontSize={compact ? '9' : '10.5'}
                  fontWeight={isAct ? '700' : '600'}
                  letterSpacing="0.06em"
                >
                  {m.short}
                </text>
                {!compact && (
                  <text
                    x={lbl.x}
                    y={lbl.y + 10}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={delta > 0 ? '#2EE6A6' : delta < 0 ? '#F59E0B' : '#94A3B8'}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {val.toFixed(1)}
                    {delta != null && delta !== 0 ? ` (${delta > 0 ? '+' : ''}${delta})` : ''}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-1 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2EE6A6] shadow-[0_0_8px_#2EE6A6]" />
          <span className="text-slate-200 font-medium">This Week</span>
        </span>
        {previousScores && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400/40 border border-slate-400/60 border-dashed" />
            <span>Last Week (low color)</span>
          </span>
        )}
        {showPotential && potentialScores && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#D6B26E]" />
            <span className="text-[#D6B26E]">Achievable Potential</span>
          </span>
        )}
      </div>

      {/* Tap / Hover Detail Pill */}
      {!compact && (
        <div className="mt-3 w-full min-h-[44px] rounded-xl bg-white/[0.03] border border-white/[0.06] px-3.5 py-2 flex items-center justify-between text-xs">
          {activeMetric ? (
            <>
              <div>
                <span className="font-semibold text-white">{activeMetric.label}</span>
                <span className="text-slate-400 ml-2 hidden sm:inline">• {activeMetric.focus}</span>
              </div>
              <div className="flex items-center gap-3 font-mono-num">
                <span className="text-[#2EE6A6] font-bold">Now {currVal.toFixed(1)}</span>
                {prevVal != null && <span className="text-slate-400">Prev {prevVal.toFixed(1)}</span>}
                {diff != null && (
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${
                      diff > 0
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : diff < 0
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                )}
                {showPotential && potVal != null && (
                  <span className="text-[#D6B26E]">Pot {potVal.toFixed(1)}</span>
                )}
              </div>
            </>
          ) : (
            <span className="text-slate-400 mx-auto text-[11px]">
              Tap or hover any axis on the spider graph to inspect exact weekly deltas
            </span>
          )}
        </div>
      )}
    </div>
  );
}

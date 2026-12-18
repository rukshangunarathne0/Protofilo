import React, { useState } from 'react';
import { METRIC_KEYS } from '../data/rukshanProfile';
import { getT } from '../i18n/translations';

export default function RadarSpiderChart({
  currentScores,
  previousScores = null,
  potentialScores = null,
  showPotential = false,
  compact = false,
  lang = 'en',
}) {
  const [activeKey, setActiveKey] = useState(null);
  const t = getT(lang);

  const size = compact ? 248 : 336;
  const cx = size / 2;
  const cy = size / 2;
  const radius = compact ? 80 : 114;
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
  const activeMeta = activeMetric ? t.metrics[activeMetric.key] : null;
  const currVal = activeMetric ? currentScores?.[activeMetric.key] : null;
  const prevVal = activeMetric && previousScores ? previousScores?.[activeMetric.key] : null;
  const potVal = activeMetric && potentialScores ? potentialScores?.[activeMetric.key] : null;
  const diff = currVal != null && prevVal != null ? +(currVal - prevVal).toFixed(1) : null;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-full flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className={`w-full ${compact ? 'max-w-[248px]' : 'max-w-[336px]'} h-auto select-none overflow-visible`}
          role="img"
          aria-label="Face ratings chart comparing current week versus previous week"
        >
          {/* Matte concentric rings */}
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
                stroke={ringVal === 10 ? '#32323A' : '#23232A'}
                strokeWidth={ringVal === 10 ? 1 : 0.75}
              />
            );
          })}

          {/* Spokes */}
          {METRIC_KEYS.map((m, idx) => {
            const outer = getPoint(idx, 10);
            return (
              <line
                key={m.key}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={activeKey === m.key ? '#71717A' : '#23232A'}
                strokeWidth={activeKey === m.key ? 1.2 : 0.75}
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
                  fill="#52525B"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {v}
                </text>
              );
            })}

          {/* Optional potential ring */}
          {showPotential && potentialScores && (
            <polygon
              points={toPolygonPoints(potentialScores)}
              fill="none"
              stroke="#E5A95E"
              strokeOpacity="0.6"
              strokeWidth="1.15"
              strokeDasharray="4 4"
            />
          )}

          {/* Previous week — muted low-opacity gray */}
          {previousScores && (
            <polygon
              points={toPolygonPoints(previousScores)}
              fill="rgba(161, 161, 170, 0.12)"
              stroke="rgba(161, 161, 170, 0.45)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
          )}

          {/* Current week — clean matte mint fill + crisp stroke (no neon blur) */}
          <polygon
            points={toPolygonPoints(currentScores)}
            fill="rgba(52, 211, 153, 0.16)"
            stroke="#34D399"
            strokeWidth="1.8"
          />

          {/* Previous dots */}
          {previousScores &&
            METRIC_KEYS.map((m, idx) => {
              const p = getPoint(idx, previousScores[m.key] ?? 5);
              return (
                <circle
                  key={`prev-${m.key}`}
                  cx={p.x}
                  cy={p.y}
                  r={compact ? 2 : 2.5}
                  fill="#71717A"
                />
              );
            })}

          {/* Current interactive nodes & axis labels */}
          {METRIC_KEYS.map((m, idx) => {
            const val = currentScores?.[m.key] ?? 5;
            const p = getPoint(idx, val);
            const lbl = getPoint(idx, compact ? 12.2 : 12.1);
            const isAct = activeKey === m.key;
            const delta = previousScores ? +(val - (previousScores[m.key] ?? val)).toFixed(1) : null;
            const shortText = t.metrics[m.key]?.short || m.short;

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
                  r={isAct ? 5.2 : compact ? 3 : 3.6}
                  fill={isAct ? '#FAFAFA' : '#34D399'}
                  stroke="#0B0B0D"
                  strokeWidth="1.5"
                />
                <text
                  x={lbl.x}
                  y={lbl.y - (compact ? 0 : 3)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isAct ? '#FAFAFA' : '#A1A1AA'}
                  fontSize={compact ? '9' : lang === 'si' ? '9.5' : '10'}
                  fontWeight={isAct ? '600' : '500'}
                >
                  {shortText}
                </text>
                {!compact && (
                  <text
                    x={lbl.x}
                    y={lbl.y + 10}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={delta > 0 ? '#34D399' : delta < 0 ? '#E5A95E' : '#71717A'}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="500"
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

      {/* Minimal Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-1.5 text-[11px] text-[#8E8E98]">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
          <span className="text-[#E4E4E7] font-medium">{t.scan.legendCurrent}</span>
        </span>
        {previousScores && (
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#71717A]" />
            <span>{t.scan.legendPrev}</span>
          </span>
        )}
        {showPotential && potentialScores && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#E5A95E]" />
            <span className="text-[#E5A95E]">{t.scan.legendPot}</span>
          </span>
        )}
      </div>

      {/* Clean detail bar */}
      {!compact && (
        <div className="mt-3 w-full min-h-[40px] rounded-xl bg-[#1A1A1F] border border-[#26262E] px-3.5 py-2 flex items-center justify-between text-xs">
          {activeMetric && activeMeta ? (
            <>
              <div className="truncate pr-2">
                <span className="font-semibold text-white">{activeMeta.label}</span>
                <span className="text-[#8E8E98] ml-2 hidden sm:inline">{activeMeta.focus}</span>
              </div>
              <div className="flex items-center gap-2.5 font-mono-num shrink-0">
                <span className="text-[#34D399] font-semibold">
                  {t.scan.now} {currVal.toFixed(1)}
                </span>
                {prevVal != null && (
                  <span className="text-[#8E8E98]">
                    {t.scan.prev} {prevVal.toFixed(1)}
                  </span>
                )}
                {diff != null && (
                  <span
                    className={`font-semibold ${
                      diff > 0 ? 'text-[#34D399]' : diff < 0 ? 'text-[#E5A95E]' : 'text-[#71717A]'
                    }`}
                  >
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                )}
                {showPotential && potVal != null && (
                  <span className="text-[#E5A95E]">
                    {t.scan.pot} {potVal.toFixed(1)}
                  </span>
                )}
              </div>
            </>
          ) : (
            <span className="text-[#71717A] mx-auto text-[11px]">{t.scan.chartHint}</span>
          )}
        </div>
      )}
    </div>
  );
}

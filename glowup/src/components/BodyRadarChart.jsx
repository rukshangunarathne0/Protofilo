import React, { useState } from 'react';
import { BODY_PARTS, getBodyRank } from '../utils/bodyAnalyzer';

export default function BodyRadarChart({
  currentScores,
  previousScores = null,
  compact = false,
  lang = 'en',
}) {
  const [activeKey, setActiveKey] = useState(null);
  const si = lang === 'si';

  const size = compact ? 236 : 316;
  const cx = size / 2;
  const cy = size / 2;
  const radius = compact ? 76 : 108;
  const count = BODY_PARTS.length;
  const rings = [2, 4, 6, 8, 10];

  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, value)) / 10) * radius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPoly = (scoreObj) =>
    BODY_PARTS.map((bp, idx) => {
      const p = getPoint(idx, scoreObj?.[bp.key] ?? 4);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  const activePart = BODY_PARTS.find((b) => b.key === activeKey);
  const currVal = activePart ? currentScores?.[activePart.key] : null;
  const prevVal = activePart && previousScores ? previousScores?.[activePart.key] : null;
  const diff = currVal != null && prevVal != null ? +(currVal - prevVal).toFixed(1) : null;
  const activeRank = currVal != null ? getBodyRank(currVal) : null;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="relative w-full flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className={`w-full ${compact ? 'max-w-[236px]' : 'max-w-[316px]'} h-auto select-none overflow-visible`}
          role="img"
          aria-label="Overall body spider chart comparing now versus last time"
        >
          {rings.map((ringVal) => {
            const pts = BODY_PARTS.map((_, idx) => {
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

          {BODY_PARTS.map((bp, idx) => {
            const outer = getPoint(idx, 10);
            return (
              <line
                key={bp.key}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={activeKey === bp.key ? '#71717A' : '#23232A'}
                strokeWidth={activeKey === bp.key ? 1.2 : 0.75}
              />
            );
          })}

          {/* Last time — muted low-color dashed polygon */}
          {previousScores && (
            <polygon
              points={toPoly(previousScores)}
              fill="rgba(161, 161, 170, 0.12)"
              stroke="rgba(161, 161, 170, 0.45)"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
          )}

          {/* Now — crisp matte mint */}
          <polygon
            points={toPoly(currentScores)}
            fill="rgba(52, 211, 153, 0.17)"
            stroke="#34D399"
            strokeWidth="1.8"
          />

          {previousScores &&
            BODY_PARTS.map((bp, idx) => {
              const p = getPoint(idx, previousScores[bp.key] ?? 4);
              return (
                <circle key={`prev-${bp.key}`} cx={p.x} cy={p.y} r={2.3} fill="#71717A" />
              );
            })}

          {BODY_PARTS.map((bp, idx) => {
            const val = currentScores?.[bp.key] ?? 4;
            const p = getPoint(idx, val);
            const lbl = getPoint(idx, compact ? 12.2 : 12.1);
            const isAct = activeKey === bp.key;
            const delta = previousScores ? +(val - (previousScores[bp.key] ?? val)).toFixed(1) : null;
            return (
              <g
                key={bp.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveKey(bp.key)}
                onMouseLeave={() => setActiveKey(null)}
                onClick={() => setActiveKey((prev) => (prev === bp.key ? null : bp.key))}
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
                  fontSize={compact ? '9' : '10'}
                  fontWeight={isAct ? '600' : '500'}
                >
                  {si ? bp.shortSi : bp.short}
                </text>
                {!compact && (
                  <text
                    x={lbl.x}
                    y={lbl.y + 10}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={delta > 0 ? '#34D399' : '#71717A'}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="500"
                  >
                    {val.toFixed(1)}
                    {delta != null && delta > 0 ? ` (+${delta})` : ''}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-1.5 text-[11px] text-[#8E8E98]">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
          <span className="text-[#E4E4E7] font-medium">{si ? 'දැන්' : 'Now'}</span>
        </span>
        {previousScores && (
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#71717A]" />
            <span>{si ? 'පෙර' : 'Last time'}</span>
          </span>
        )}
      </div>

      {!compact && (
        <div className="mt-3 w-full min-h-[38px] rounded-xl bg-[#1A1A1F] border border-[#26262E] px-3.5 py-2 flex items-center justify-between text-xs">
          {activePart && activeRank ? (
            <>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-white">
                  {si ? activePart.labelSi : activePart.label}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-semibold"
                  style={{ color: activeRank.color, backgroundColor: activeRank.bg }}
                >
                  {activeRank.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5 font-mono-num">
                <span className="text-[#34D399] font-semibold">{currVal.toFixed(1)}/10</span>
                {prevVal != null && (
                  <span className="text-[#8E8E98]">
                    {si ? 'පෙර' : 'Last'} {prevVal.toFixed(1)}
                  </span>
                )}
                {diff != null && diff !== 0 && (
                  <span className={diff > 0 ? 'text-[#34D399]' : 'text-[#E5A95E]'}>
                    {diff > 0 ? `+${diff}` : diff}
                  </span>
                )}
              </div>
            </>
          ) : (
            <span className="text-[#71717A] mx-auto text-[11px]">
              {si
                ? 'ශරීර අංශයක ලකුණු සහ Rank බැලීමට තට්ටු කරන්න'
                : 'Tap any body part on the chart to inspect score & rank'}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

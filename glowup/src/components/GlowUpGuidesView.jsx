import React, { useState } from 'react';
import { AlertTriangle, Check, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { GLOWUP_GUIDES } from '../data/rukshanProfile';
import { GLOWUP_GUIDES_SI, getT } from '../i18n/translations';

export default function GlowUpGuidesView({ lang = 'en' }) {
  const [openId, setOpenId] = useState('eyes');
  const t = getT(lang);

  const guides = GLOWUP_GUIDES.map((g) => {
    if (lang === 'si' && GLOWUP_GUIDES_SI[g.id]) {
      return { id: g.id, ...GLOWUP_GUIDES_SI[g.id] };
    }
    return g;
  });

  return (
    <div className="space-y-4">
      <div className="surface rounded-2xl p-5">
        <h1 className="text-lg font-semibold text-white tracking-tight">{t.guides.title}</h1>
        <p className="text-xs text-[#8E8E98] mt-1 leading-relaxed">{t.guides.subtitle}</p>
      </div>

      {/* Feature Accordions */}
      <div className="surface rounded-2xl overflow-hidden divide-y divide-[#24242A]">
        {guides.map((g) => {
          const isOpen = openId === g.id;
          return (
            <div key={g.id}>
              <button
                onClick={() => setOpenId(isOpen ? '' : g.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#19191E] transition"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-white">{g.title}</h2>
                    <span className="px-2 py-0.5 rounded bg-[#1F1F25] text-[#A1A1AA] text-[11px]">
                      {g.tag}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8E98] mt-0.5 line-clamp-1">{g.currentStrength}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#A1A1AA] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#71717A] shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 bg-[#111114] border-t border-[#222228] space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#16161B] border border-[#24242A] p-3.5">
                      <div className="text-[11px] font-medium text-[#34D399]">
                        {t.guides.strengthLabel}
                      </div>
                      <p className="text-xs text-[#D4D4D8] mt-1 leading-relaxed">
                        {g.currentStrength}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#16161B] border border-[#24242A] p-3.5">
                      <div className="text-[11px] font-medium text-[#E5A95E]">
                        {t.guides.blockerLabel}
                      </div>
                      <p className="text-xs text-[#D4D4D8] mt-1 leading-relaxed">{g.blocker}</p>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-white mb-2.5">
                      {t.guides.actionsLabel}
                    </div>
                    <ul className="space-y-2">
                      {g.actions.map((step, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs text-[#D4D4D8] leading-relaxed"
                        >
                          <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl bg-[#16161B] border border-[#24242A] p-3 text-xs text-[#D4D4D8]">
                    <Clock className="w-4 h-4 text-[#8E8E98] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white">{t.guides.timelineLabel}: </span>
                      {g.timeline}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl bg-[#251517] border border-[#4C2327] p-3 text-xs text-[#FCA5A5]">
                    <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#FECACA]">{t.guides.mythLabel}: </span>
                      {g.mythWarning}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 1 Week -> 1 Year Timeline */}
      <div className="surface rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">{t.guides.roadmapTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {t.roadmap.map((r, idx) => (
            <div
              key={r.step}
              className="rounded-xl bg-[#111114] border border-[#222228] p-3.5"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-white font-mono-num">{r.step}</span>
                <span className="text-[11px] text-[#71717A] font-mono-num">
                  {t.guides.stage} 0{idx + 1}
                </span>
              </div>
              <div className="text-xs font-semibold text-[#E4E4E7]">{r.title}</div>
              <p className="text-xs text-[#8E8E98] mt-1 leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

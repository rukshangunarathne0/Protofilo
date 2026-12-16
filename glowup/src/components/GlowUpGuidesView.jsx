import React, { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronUp,
  Award,
} from 'lucide-react';
import { GLOWUP_GUIDES } from '../data/rukshanProfile';

const ROADMAP = [
  {
    step: '1 Week',
    title: 'Instant Framing & Debloat',
    desc: 'Squared 3–4mm goatee, clean brow center, 10s×3 cold splash, 3L water & less Nestomalt sugar visibly tighten your jaw & curls.',
  },
  {
    step: '2 Weeks',
    title: 'Eyes & Lip Tone Catch Up',
    desc: 'Phone away from bed → 7h+ sleep clears under-eye darkness. Nightly Vaseline + zero Sunday smoke restores healthy lips.',
  },
  {
    step: '1 Month',
    title: 'Jan 8 Photo Shift',
    desc: 'Tapered square curly haircut locks in frame; smoother matte skin; first clean pull-up & tighter upper-body posture.',
  },
  {
    step: '3 Months',
    title: 'Clear Real Glow-Up',
    desc: 'Even skin texture, sharp rested eyes, crisp jawline, and lateral raises + dips start filling out fitted polos across shoulders.',
  },
  {
    step: '6 Months',
    title: 'People Clearly Notice',
    desc: '63–65kg lean build, wider back/shoulders, effortless dark old-money uniform — matching your Potential target in real life.',
  },
  {
    step: '1 Year',
    title: 'Full Man-Level Autopilot',
    desc: '10+ pull-ups, tuck planche progressions, clear skin, finished dental work, calm presence & self-discipline locked in.',
  },
];

export default function GlowUpGuidesView() {
  const [openId, setOpenId] = useState('eyes');

  return (
    <div className="space-y-5">
      <div className="glass-card-gold rounded-2xl p-4 sm:p-5">
        <div className="text-[11px] uppercase tracking-[0.16em] text-[#D6B26E] font-semibold flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Science-Backed Glow-Up Lab (Zero TikTok BS)
        </div>
        <h2 className="text-xl font-bold text-white mt-1">
          Exact Protocols for Eyes, Jawline, Hair, Nose, Lips &amp; Skin
        </h2>
        <p className="text-xs text-slate-300/80 mt-0.5">
          Tailored to your real photos, oily skin, curly hair, fixed dental plate, and Colombo budget. Tap any feature to open your playbook.
        </p>
      </div>

      {/* Interactive Feature Accordions */}
      <div className="space-y-3">
        {GLOWUP_GUIDES.map((g) => {
          const isOpen = openId === g.id;
          return (
            <div key={g.id} className="glass-card rounded-2xl overflow-hidden transition">
              <button
                onClick={() => setOpenId(isOpen ? '' : g.id)}
                className="w-full px-4 sm:px-5 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-white/[0.02]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">{g.title}</h3>
                    <span className="px-2 py-0.5 rounded-md bg-[#D6B26E]/15 text-[#EED29A] text-[10px] font-semibold">
                      {g.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{g.currentStrength}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-[#D6B26E] shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-white/[0.06] space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-500/20 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                        Your Current Strength
                      </div>
                      <p className="text-xs text-slate-200 mt-1 leading-relaxed">{g.currentStrength}</p>
                    </div>
                    <div className="rounded-xl bg-amber-500/[0.07] border border-amber-500/20 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                        What’s Holding It Back
                      </div>
                      <p className="text-xs text-slate-200 mt-1 leading-relaxed">{g.blocker}</p>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                      Exact Action Protocol
                    </div>
                    <ul className="space-y-2">
                      {g.actions.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-[#2EE6A6] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 text-xs text-slate-300">
                    <Clock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-white">Timeline: </span>
                      {g.timeline}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-200">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-rose-300">TikTok Myth Warning: </span>
                      {g.mythWarning}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 1 Week → 1 Year Master Roadmap */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-[#D6B26E]" />
          <h3 className="text-base font-bold text-white">
            Honest Transformation Timeline (1 Week → 1 Year)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ROADMAP.map((r, idx) => (
            <div
              key={r.step}
              className="rounded-xl bg-[#090D14] border border-white/[0.07] p-3.5 relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="px-2 py-0.5 rounded-md bg-[#2EE6A6]/15 text-[#2EE6A6] text-[11px] font-bold font-mono-num">
                  {r.step}
                </span>
                <span className="text-[10px] text-slate-500 font-mono-num">STAGE 0{idx + 1}</span>
              </div>
              <div className="text-sm font-bold text-white">{r.title}</div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

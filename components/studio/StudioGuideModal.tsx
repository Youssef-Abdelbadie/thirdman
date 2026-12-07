'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Sparkles, X } from 'lucide-react';

interface StudioGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const StudioGuideModal: React.FC<StudioGuideModalProps> = ({
  open,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/[0.1] bg-panel/95 p-5 shadow-hud backdrop-blur-xl sm:p-7"
          >
            {/* Header */}
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-cyanAccent/35 bg-cyanAccent/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-cyanAccent">
                  <Sparkles className="h-3 w-3" />
                  <span>Studio Quick-Guide</span>
                </div>
                <h2
                  id="studio-guide-title"
                  className="text-xl font-extrabold tracking-tight text-white sm:text-2xl"
                >
                  Build Your Playbook in 4 Steps
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick guide"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-obsidian/80 text-slate-400 transition hover:border-white/25 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 4 Animated Mini-Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Card 1: Move Players & Ball */}
              <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-obsidian/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyanAccent">
                    01 · Move Players &amp; Ball
                  </span>
                  <span className="rounded border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                    Move
                  </span>
                </div>

                {/* Mini Animated Pitch */}
                <div className="relative mb-3 h-28 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0B291E]">
                  <svg
                    viewBox="0 0 140 80"
                    className="h-full w-full"
                    preserveAspectRatio="none"
                  >
                    <g
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="0.8"
                    >
                      <rect x="4" y="4" width="132" height="72" />
                      <line x1="70" y1="4" x2="70" y2="76" />
                      <circle cx="70" cy="40" r="11" />
                    </g>
                    {/* Faint drag path */}
                    <line
                      x1="40"
                      y1="52"
                      x2="90"
                      y2="28"
                      stroke="rgba(0,229,255,0.3)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  </svg>

                  {/* Animated Player + Drag Ring */}
                  <motion.div
                    animate={{ x: [28, 86, 28], y: [56, 22, 56] }}
                    transition={{
                      duration: 3.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute top-0 left-0 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-cyanAccent bg-[#0A2533] font-mono text-[10px] font-bold text-cyanAccent shadow-cyanGlow"
                  >
                    10
                    <span className="pointer-events-none absolute -inset-1.5 rounded-full border border-cyanAccent/40 animate-ping" />
                  </motion.div>

                  {/* Animated Ball */}
                  <motion.div
                    animate={{ x: [44, 102, 44], y: [50, 32, 50] }}
                    transition={{
                      duration: 3.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute top-0 left-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]"
                  />
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  Drag any player or the ball with the <strong className="text-white">Move</strong> tool.
                  The pitch auto-locks to 2D Top-Down for exact placement.
                </p>
              </div>

              {/* Card 2: Draw Arrows & Custom Zones */}
              <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-obsidian/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyanAccent">
                    02 · Draw Arrows &amp; Zones
                  </span>
                  <div className="flex gap-1 font-mono text-[9px] font-semibold">
                    <span className="rounded border border-cyanAccent/50 bg-cyanAccent/15 px-1.5 py-0.5 text-cyan-200">
                      Pass
                    </span>
                    <span className="rounded border border-amberAccent/50 bg-amberAccent/15 px-1.5 py-0.5 text-amber-200">
                      Press
                    </span>
                    <span className="rounded border border-crimsonAccent/50 bg-crimsonAccent/15 px-1.5 py-0.5 text-red-200">
                      Zone
                    </span>
                  </div>
                </div>

                {/* Mini Animated Arrows + Zone */}
                <div className="relative mb-3 h-28 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0B291E]">
                  <svg
                    viewBox="0 0 140 80"
                    className="h-full w-full"
                    preserveAspectRatio="none"
                  >
                    <g
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="0.8"
                    >
                      <rect x="4" y="4" width="132" height="72" />
                      <rect x="108" y="18" width="28" height="44" />
                    </g>

                    {/* Animated Custom Zone */}
                    <motion.rect
                      x="84"
                      y="14"
                      rx="3"
                      animate={{ width: [0, 38, 38], height: [0, 26, 26], opacity: [0.3, 0.9, 0.9] }}
                      transition={{
                        duration: 3.4,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                      fill="rgba(0, 229, 255, 0.18)"
                      stroke="#00E5FF"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />

                    {/* Pass Arrow (dashed cyan) */}
                    <motion.line
                      x1="28"
                      y1="44"
                      x2="96"
                      y2="28"
                      stroke="#00E5FF"
                      strokeWidth="1.8"
                      strokeDasharray="4 2.5"
                      animate={{ pathLength: [0, 1, 1] }}
                      transition={{ duration: 3.4, repeat: Infinity }}
                    />

                    {/* Press Arrow (amber) */}
                    <motion.line
                      x1="56"
                      y1="62"
                      x2="82"
                      y2="50"
                      stroke="#F59E0B"
                      strokeWidth="1.8"
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 2.2, repeat: Infinity }}
                    />

                    {/* Run Arrow (white) */}
                    <line
                      x1="64"
                      y1="22"
                      x2="96"
                      y2="22"
                      stroke="#E2E8F0"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <span className="absolute top-4 right-5 rounded border border-cyanAccent/60 bg-obsidian/90 px-1.5 py-0.5 font-mono text-[8px] font-bold text-cyan-200">
                    HALF-SPACE
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  Draw <strong className="text-cyanAccent">Pass</strong>,{' '}
                  <strong className="text-white">Run</strong>, and{' '}
                  <strong className="text-amberAccent">Press</strong> arrows or drag a custom{' '}
                  <strong className="text-red-300">Zone</strong> box.
                </p>

                <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-white/[0.07] bg-panel/80 px-2.5 py-2 text-[11px] leading-snug text-slate-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amberAccent" />
                  <span>
                    Auto Danger Zones are a smart heuristic guide—not absolute in
                    every match context. Use the{' '}
                    <strong className="text-slate-200">Zone</strong> tool anytime to
                    highlight your own spaces or targets.
                  </span>
                </div>
              </div>

              {/* Card 3: Animate Frame by Frame */}
              <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-obsidian/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyanAccent">
                    03 · Animate Frame by Frame
                  </span>
                  <motion.span
                    animate={{ scale: [1, 1.06, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="rounded bg-cyanAccent px-2 py-0.5 font-mono text-[10px] font-bold text-obsidian"
                  >
                    + Add Frame
                  </motion.span>
                </div>

                {/* Mini Timeline + Interpolation */}
                <div className="relative mb-3 flex h-28 w-full flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0B291E] p-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-cyanAccent/60 bg-obsidian/90 px-2 py-0.5 font-mono text-[10px] font-bold text-cyanAccent">
                      F1
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-r from-cyanAccent to-amberAccent/70" />
                    <span className="rounded border border-white/25 bg-obsidian/90 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      F2
                    </span>
                  </div>

                  <div className="relative h-10 w-full">
                    <div className="absolute top-1/2 right-8 left-8 h-0.5 -translate-y-1/2 border-t border-dashed border-cyanAccent/45" />
                    <motion.div
                      animate={{ left: ['12%', '78%', '12%'] }}
                      transition={{
                        duration: 2.8,
                        repeat: Infinity,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-2 border-cyanAccent bg-[#0A2533] font-mono text-[10px] font-bold text-cyanAccent shadow-cyanGlow"
                    >
                      9
                    </motion.div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  Start an arrow on a player or the ball to bind it, then click{' '}
                  <strong className="text-white">+ Add Frame</strong>. The engine
                  moves them smoothly between frames.
                </p>
              </div>

              {/* Card 4: 2.5D Views & Share */}
              <div className="flex flex-col rounded-2xl border border-white/[0.08] bg-obsidian/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyanAccent">
                    04 · 2.5D Views &amp; Share
                  </span>
                  <span className="rounded border border-cyanAccent/50 bg-cyanAccent/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                    Broadcast
                  </span>
                </div>

                {/* Mini 2.5D Perspective Preview */}
                <div className="relative mb-3 flex h-28 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#080C15] p-3">
                  <motion.div
                    animate={{ rotateX: [0, 38, 38, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ transformPerspective: 320 }}
                    className="h-14 w-40 rounded-lg border border-cyanAccent/45 bg-[#0B291E] shadow-[0_8px_20px_rgba(0,229,255,0.18)]"
                  >
                    <div className="grid h-full grid-cols-3 gap-px p-1.5 opacity-60">
                      <div className="rounded-sm bg-cyanAccent/20" />
                      <div className="rounded-sm bg-cyanAccent/10" />
                      <div className="rounded-sm bg-amberAccent/20" />
                    </div>
                  </motion.div>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded bg-cyanAccent px-2 py-0.5 font-mono text-[9px] font-bold text-obsidian">
                      Save &amp; Share
                    </span>
                    <span className="rounded border border-white/10 bg-panel px-2 py-0.5 font-mono text-[9px] text-cyanAccent">
                      /studio/a8x2k9
                    </span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">
                  Switch between <strong className="text-white">2D</strong> and{' '}
                  <strong className="text-white">Broadcast</strong> cameras, toggle
                  Voronoi or Offside overlays, and click{' '}
                  <strong className="text-cyanAccent">Save &amp; Share</strong> to send
                  your link.
                </p>
              </div>
            </div>

            {/* Footer CTA */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <span className="font-mono text-[11px] text-slate-400">
                Tip: Reopen this guide anytime using the{' '}
                <strong className="text-slate-200">? Guide</strong> button.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-xl bg-cyanAccent px-5 py-2.5 text-xs font-bold text-obsidian shadow-cyanGlow transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Start Building</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

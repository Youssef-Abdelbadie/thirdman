'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronRight, Info, Radio, Tv, Zap } from 'lucide-react';
import type { CuratedTacticMeta, TacticPhase } from '@/types/tactics';
import { getCategoryLabel } from '@/data/curated';
import { useTacticStore } from '@/store/useTacticStore';
import { TacticalPitch } from '@/components/pitch/TacticalPitch';
import { BottomPlaybackHud, TopPitchHud } from '@/components/hud/PitchControls';
import { Navbar } from '@/components/layout/Navbar';

interface BreakdownViewerProps {
  meta: CuratedTacticMeta;
}

export const BreakdownViewer: React.FC<BreakdownViewerProps> = ({ meta }) => {
  const router = useRouter();
  const {
    tactic,
    activePhase,
    activeFrameIndex,
    isPlaying,
    playbackSpeed,
    camera,
    overlays,
    loadTactic,
    setFrameIndex,
    nextFrame,
    prevFrame,
    togglePlay,
    setIsPlaying,
    setPlaybackSpeed,
    setCamera,
    toggleOverlay,
    forkToStudio,
  } = useTacticStore();

  const [spaceControl, setSpaceControl] = useState<{
    home: number;
    away: number;
  } | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ignoreObserverRef = useRef(false);

  const primaryPhase: TacticPhase =
    meta.tactic.phases.outOfPossession.length >
    meta.tactic.phases.inPossession.length
      ? 'outOfPossession'
      : 'inPossession';

  // Load curated tactic locked to its primary phase on mount / slug change
  useEffect(() => {
    loadTactic(meta.tactic, primaryPhase);
  }, [meta, primaryPhase, loadTactic]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.round(2300 / playbackSpeed);
    const timer = setInterval(() => {
      nextFrame();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, nextFrame]);

  // Scrollytelling IntersectionObserver for narrative cards
  useEffect(() => {
    const elements = cardRefs.current.filter(Boolean) as HTMLButtonElement[];
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isPlaying || ignoreObserverRef.current) return;
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (
              !bestEntry ||
              entry.intersectionRatio > bestEntry.intersectionRatio
            ) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const idxAttr = bestEntry.target.getAttribute('data-step-index');
          const idx = idxAttr ? Number(idxAttr) : NaN;
          if (!Number.isNaN(idx)) {
            setFrameIndex(idx);
          }
        }
      },
      {
        root: null,
        rootMargin: '-32% 0px -38% 0px',
        threshold: [0.25, 0.55, 0.85],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activePhase, isPlaying, setFrameIndex, tactic.slug]);

  const handleSelectStep = (idx: number) => {
    setIsPlaying(false);
    setFrameIndex(idx);
    ignoreObserverRef.current = true;
    cardRefs.current[idx]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    setTimeout(() => {
      ignoreObserverRef.current = false;
    }, 600);
  };

  const handleSpaceControl = useCallback((home: number, away: number) => {
    setSpaceControl((prev) =>
      prev && prev.home === home && prev.away === away ? prev : { home, away }
    );
  }, []);

  const handleFork = () => {
    forkToStudio(tactic);
    router.push('/studio');
  };

  const activeDisplayTactic =
    tactic.slug === meta.tactic.slug ? tactic : meta.tactic;
  const frames = activeDisplayTactic.phases[primaryPhase];
  const safeFrameIndex = Math.min(activeFrameIndex, Math.max(0, frames.length - 1));
  const currentFrame = frames[safeFrameIndex] ?? frames[0];
  const accent = meta.tactic.manager?.accentColor ?? '#00E5FF';

  if (!currentFrame) return null;

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar />

      <div className="mx-auto flex max-w-[1600px] flex-col lg:flex-row">
        {/* LEFT / TOP STICKY PITCH VIEWPORT (70% Desktop, 45vh Mobile) */}
        <section className="sticky top-14 z-30 flex h-[45vh] min-h-[340px] w-full flex-col justify-between border-b border-white/[0.08] bg-obsidian/95 p-2.5 backdrop-blur-md lg:h-[calc(100vh-3.5rem)] lg:w-[70%] lg:border-b-0 lg:border-r lg:p-5">
          {/* Top Floating HUD */}
          <div className="z-20">
            <TopPitchHud
              camera={camera}
              activePhase={primaryPhase}
              overlays={overlays}
              showPhaseToggle={false}
              spaceControl={spaceControl}
              onCameraChange={setCamera}
              onToggleOverlay={toggleOverlay}
            />
          </div>

          {/* Core 2D / 2.5D Pitch */}
          <div className="relative my-auto flex flex-1 items-center justify-center overflow-hidden px-1 py-2 sm:px-6">
            <div className="w-full max-w-[900px]">
              <TacticalPitch
                frame={currentFrame}
                phase={primaryPhase}
                camera={camera}
                overlays={overlays}
                playbackSpeed={playbackSpeed}
                compact={false}
                onSpaceControlChange={handleSpaceControl}
              />
            </div>
          </div>

          {/* Bottom Playback Bar */}
          <div className="z-20">
            <BottomPlaybackHud
              frames={frames}
              activeFrameIndex={safeFrameIndex}
              isPlaying={isPlaying}
              playbackSpeed={playbackSpeed}
              onTogglePlay={togglePlay}
              onPrevFrame={() => {
                setIsPlaying(false);
                prevFrame();
              }}
              onNextFrame={() => {
                setIsPlaying(false);
                nextFrame();
              }}
              onSelectFrame={(idx) => {
                setIsPlaying(false);
                setFrameIndex(idx);
              }}
              onSpeedChange={setPlaybackSpeed}
              onForkInStudio={handleFork}
            />
          </div>
        </section>

        {/* RIGHT / BOTTOM SCROLLYTELLING NARRATIVE (30% Desktop) */}
        <aside className="w-full px-4 py-6 sm:px-6 lg:w-[30%] lg:py-8">
          <div className="mb-6 border-b border-white/[0.08] pb-5">
            <Link
              href={`/library/${meta.tactic.category}`}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-cyanAccent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to {getCategoryLabel(meta.tactic.category)}</span>
            </Link>

            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                {meta.tactic.manager?.club}
              </span>
            </div>

            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
              {meta.tactic.manager?.name}
            </h1>
            <p className="mt-1 text-sm font-medium text-cyanAccent">
              {meta.subtitle}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-cyanAccent/30 bg-cyanAccent/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                {getCategoryLabel(meta.tactic.category)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-panel px-2.5 py-1 font-mono text-[11px] text-slate-200">
                <Radio className="h-3 w-3 text-cyanAccent" />
                {primaryPhase === 'inPossession'
                  ? 'Phase: In Possession'
                  : 'Phase: Out of Possession'}
              </span>
              <span className="rounded-md border border-white/10 bg-panel px-2.5 py-1 font-mono text-[11px] text-slate-400">
                {frames.length} Keyframes
              </span>
            </div>

            {meta.tactic.matchReference && (
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-panel/75 p-3.5 backdrop-blur-md">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-cyanAccent">
                    <Tv className="h-3.5 w-3.5" />
                    Real-Match Reference
                  </span>
                  <span className="rounded-md border border-white/10 bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    {meta.tactic.matchReference.competition} ·{' '}
                    {meta.tactic.matchReference.date}
                  </span>
                </div>
                <p className="text-sm font-bold text-white">
                  {meta.tactic.matchReference.fixture}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {meta.tactic.matchReference.note}
                </p>
                <p className="mt-2.5 flex items-start gap-1.5 border-t border-white/[0.06] pt-2 text-[11px] leading-snug text-slate-400/80">
                  <Info className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                  <span>
                    Conceptual tactical model illustrating this principle — inspired
                    by patterns from this fixture, not a literal clip recreation.
                  </span>
                </p>
              </div>
            )}
          </div>

          {/* Scrollytelling Step Cards */}
          <div className="space-y-4 pb-24 lg:pb-40">
            {frames.map((frame, idx) => {
              const active = idx === safeFrameIndex;
              return (
                <button
                  key={`${primaryPhase}-${frame.stepId}-${idx}`}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  type="button"
                  onClick={() => handleSelectStep(idx)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all duration-300 ${
                    active
                      ? 'border-cyanAccent/70 bg-panel shadow-hud ring-1 ring-cyanAccent/30'
                      : 'border-white/[0.07] bg-panel/45 opacity-70 hover:opacity-100 hover:border-white/20'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                        active
                          ? 'bg-cyanAccent text-obsidian'
                          : 'bg-obsidian text-slate-400'
                      }`}
                    >
                      STEP {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${
                        active ? 'translate-x-0.5 text-cyanAccent' : 'text-slate-600'
                      }`}
                    />
                  </div>

                  <h2 className="text-base font-bold text-white">{frame.title}</h2>
                  {frame.trigger && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amberAccent/35 bg-amberAccent/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                      <Zap className="h-3 w-3 shrink-0 text-amberAccent" />
                      <span>{frame.trigger}</span>
                    </div>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {frame.description}
                  </p>

                  {/* Active tactical telemetry tags */}
                  {(frame.arrows.length > 0 ||
                    typeof frame.overlaysData?.offsideLineX === 'number' ||
                    (frame.overlaysData?.dangerZones?.length ?? 0) > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2.5">
                      {frame.arrows.length > 0 && (
                        <span className="rounded bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                          {frame.arrows.length} Vector
                          {frame.arrows.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {typeof frame.overlaysData?.offsideLineX === 'number' && (
                        <span className="rounded bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] text-red-300">
                          Line X={frame.overlaysData.offsideLineX}
                        </span>
                      )}
                      {(frame.overlaysData?.dangerZones?.length ?? 0) > 0 && (
                        <span className="rounded bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                          Danger Zone Active
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};

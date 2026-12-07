'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Flame,
  GitFork,
  Grid,
  Pause,
  Play,
} from 'lucide-react';
import type {
  CameraPreset,
  OverlayType,
  TacticFrame,
  TacticPhase,
} from '@/types/tactics';

interface TopPitchHudProps {
  camera: CameraPreset;
  activePhase: TacticPhase;
  overlays: Record<OverlayType, boolean>;
  showPhaseToggle?: boolean;
  spaceControl?: { home: number; away: number } | null;
  autoLockedFromCamera?: CameraPreset | null;
  onCameraChange: (cam: CameraPreset) => void;
  onRestoreCamera?: () => void;
  onPhaseChange?: (phase: TacticPhase) => void;
  onToggleOverlay: (overlay: OverlayType) => void;
}

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: '2d', label: '2D Top-Down' },
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'behindGoal', label: 'Behind Goal' },
  { id: 'touchline', label: 'Touchline' },
];

const OVERLAY_OPTIONS: Array<{
  id: OverlayType;
  label: string;
  icon: React.ReactNode;
  activeClass: string;
}> = [
  {
    id: 'offsideLine',
    label: 'Offside Line',
    icon: <Crosshair className="h-3.5 w-3.5" />,
    activeClass: 'border-crimsonAccent/60 bg-crimsonAccent/15 text-red-300',
  },
  {
    id: 'voronoi',
    label: 'Voronoi Space',
    icon: <Grid className="h-3.5 w-3.5" />,
    activeClass: 'border-cyanAccent/60 bg-cyanAccent/15 text-cyan-200',
  },
  {
    id: 'dangerZones',
    label: 'Danger Zones',
    icon: <Flame className="h-3.5 w-3.5" />,
    activeClass: 'border-amberAccent/60 bg-amberAccent/15 text-amber-200',
  },
];

export const TopPitchHud: React.FC<TopPitchHudProps> = ({
  camera,
  activePhase,
  overlays,
  showPhaseToggle = true,
  spaceControl,
  autoLockedFromCamera,
  onCameraChange,
  onRestoreCamera,
  onPhaseChange,
  onToggleOverlay,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-panel/80 px-3 py-2 backdrop-blur-md shadow-hud">
      {/* Phase Switch */}
      {showPhaseToggle && (
        <div className="flex items-center gap-1 rounded-xl bg-obsidian/80 p-1 border border-white/[0.06]">
          {(['inPossession', 'outOfPossession'] as TacticPhase[]).map((phase) => {
            const active = activePhase === phase;
            return (
              <button
                key={phase}
                type="button"
                onClick={() => onPhaseChange?.(phase)}
                className={`relative rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active ? 'text-obsidian' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="phase-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-lg ${
                      phase === 'inPossession' ? 'bg-cyanAccent' : 'bg-amberAccent'
                    }`}
                  />
                )}
                <span className="relative z-10">
                  {phase === 'inPossession' ? 'In Possession' : 'Out of Possession'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Camera Presets */}
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 hidden items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-400 xl:flex">
          <Camera className="h-3.5 w-3.5 text-cyanAccent" />
          Cam
        </span>
        {CAMERA_OPTIONS.map((cam) => {
          const active = camera === cam.id;
          return (
            <button
              key={cam.id}
              type="button"
              onClick={() => onCameraChange(cam.id)}
              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-all ${
                active
                  ? 'border-cyanAccent/60 bg-cyanAccent/15 text-cyan-200 shadow-cyanGlow'
                  : 'border-white/[0.06] bg-obsidian/60 text-slate-300 hover:border-white/20 hover:text-white'
              }`}
            >
              {cam.label}
            </button>
          );
        })}
        {autoLockedFromCamera && onRestoreCamera && (
          <button
            type="button"
            onClick={onRestoreCamera}
            className="ml-1 rounded-lg border border-amberAccent/50 bg-amberAccent/15 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amberAccent/25"
            title="Auto-locked to 2D Top-Down for precise placement"
          >
            Auto-2D · Restore
          </button>
        )}
      </div>

      {/* Analytical Overlays */}
      <div className="flex flex-wrap items-center gap-1.5">
        {OVERLAY_OPTIONS.map((ov) => {
          const active = overlays[ov.id];
          return (
            <button
              key={ov.id}
              type="button"
              onClick={() => onToggleOverlay(ov.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-all ${
                active
                  ? ov.activeClass
                  : 'border-white/[0.06] bg-obsidian/60 text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              {ov.icon}
              <span>{ov.label}</span>
            </button>
          );
        })}

        {overlays.voronoi && spaceControl && (
          <span className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-obsidian/80 px-2 py-1 font-mono text-[10px] text-slate-200">
            <span className="text-cyanAccent">{spaceControl.home}%</span>
            <span className="text-slate-500">/</span>
            <span className="text-amberAccent">{spaceControl.away}%</span>
          </span>
        )}
      </div>
    </div>
  );
};

interface BottomPlaybackHudProps {
  frames: TacticFrame[];
  activeFrameIndex: number;
  isPlaying: boolean;
  playbackSpeed: 0.5 | 1 | 1.5;
  onTogglePlay: () => void;
  onPrevFrame: () => void;
  onNextFrame: () => void;
  onSelectFrame: (index: number) => void;
  onSpeedChange: (speed: 0.5 | 1 | 1.5) => void;
  onForkInStudio?: () => void;
}

export const BottomPlaybackHud: React.FC<BottomPlaybackHudProps> = ({
  frames,
  activeFrameIndex,
  isPlaying,
  playbackSpeed,
  onTogglePlay,
  onPrevFrame,
  onNextFrame,
  onSelectFrame,
  onSpeedChange,
  onForkInStudio,
}) => {
  const speeds: Array<0.5 | 1 | 1.5> = [0.5, 1, 1.5];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-panel/85 px-3.5 py-2.5 backdrop-blur-md shadow-hud">
      {/* Transport Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onPrevFrame}
          disabled={frames.length <= 1}
          aria-label="Previous frame"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-obsidian/70 text-slate-200 transition hover:border-white/25 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          disabled={frames.length <= 1}
          aria-label={isPlaying ? 'Pause sequence' : 'Play sequence'}
          className="flex h-8 items-center gap-1.5 rounded-lg bg-cyanAccent px-3 text-xs font-bold text-obsidian transition hover:brightness-110 disabled:opacity-40"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextFrame}
          disabled={frames.length <= 1}
          aria-label="Next frame"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-obsidian/70 text-slate-200 transition hover:border-white/25 disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Frame Scrubber */}
      <div className="flex flex-1 items-center justify-center gap-1.5 overflow-x-auto px-1">
        {frames.map((frame, idx) => {
          const active = idx === activeFrameIndex;
          return (
            <button
              key={`${frame.stepId}-${idx}`}
              type="button"
              onClick={() => onSelectFrame(idx)}
              title={frame.title}
              className={`group flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                active
                  ? 'border-cyanAccent/70 bg-cyanAccent/15 text-white'
                  : 'border-white/[0.06] bg-obsidian/60 text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  active ? 'bg-cyanAccent' : 'bg-slate-600 group-hover:bg-slate-400'
                }`}
              />
              <span className="font-mono text-[11px]">F{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Speed & Fork CTA */}
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-lg border border-white/[0.06] bg-obsidian/70 p-0.5">
          {speeds.map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onSpeedChange(spd)}
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition ${
                playbackSpeed === spd
                  ? 'bg-white/15 text-cyanAccent'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        {onForkInStudio && (
          <button
            type="button"
            onClick={onForkInStudio}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amberAccent/50 bg-amberAccent/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amberAccent/25"
          >
            <GitFork className="h-3.5 w-3.5" />
            <span>Fork in Studio</span>
          </button>
        )}
      </div>
    </div>
  );
};

'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Eraser,
  MousePointer2,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react';
import type { DangerZoneColor, TacticDocument } from '@/types/tactics';
import { createStarterStudioTactic, type FormationKey } from '@/data/formations';
import { useTacticStore, type StudioTool } from '@/store/useTacticStore';
import { TacticalPitch } from '@/components/pitch/TacticalPitch';
import { BottomPlaybackHud, TopPitchHud } from '@/components/hud/PitchControls';
import { Navbar } from '@/components/layout/Navbar';
import { StudioGuideModal } from './StudioGuideModal';

const GUIDE_SEEN_KEY = 'thirdman_studio_guide_seen';

interface TacticalStudioClientProps {
  initialTactic?: TacticDocument | null;
  loadError?: string | null;
  sharedId?: string | null;
}

const FORMATIONS: FormationKey[] = ['4-3-3', '4-2-3-1', '3-2-5', '4-4-2'];
const ZONE_PRESETS = [
  'SPACE IN BEHIND',
  'HALF-SPACE',
  'PRESS TRAP',
  'ZONE 14',
];
const ZONE_COLORS: Array<{ id: DangerZoneColor; label: string; dot: string }> = [
  { id: 'cyan', label: 'Cyan', dot: 'bg-cyanAccent' },
  { id: 'amber', label: 'Amber', dot: 'bg-amberAccent' },
  { id: 'crimson', label: 'Crimson', dot: 'bg-crimsonAccent' },
];

const TOOL_BUTTONS: Array<{
  id: StudioTool;
  label: string;
  hint: string;
  accent: string;
}> = [
  {
    id: 'move',
    label: 'Move',
    hint: 'Drag players & ball',
    accent: 'border-white/25 bg-white/10 text-white',
  },
  {
    id: 'arrow-pass',
    label: 'Pass',
    hint: 'Dashed cyan vector',
    accent: 'border-cyanAccent/60 bg-cyanAccent/15 text-cyan-200',
  },
  {
    id: 'arrow-run',
    label: 'Run',
    hint: 'Solid movement vector',
    accent: 'border-slate-300/60 bg-slate-200/15 text-slate-100',
  },
  {
    id: 'arrow-press',
    label: 'Press',
    hint: 'Highlighted amber trigger',
    accent: 'border-amberAccent/60 bg-amberAccent/15 text-amber-200',
  },
  {
    id: 'zone',
    label: 'Zone',
    hint: 'Click and drag to draw custom tactical zone',
    accent: 'border-crimsonAccent/60 bg-crimsonAccent/15 text-red-200',
  },
];

export const TacticalStudioClient: React.FC<TacticalStudioClientProps> = ({
  initialTactic = null,
  loadError = null,
  sharedId = null,
}) => {
  const {
    tactic,
    activePhase,
    activeFrameIndex,
    isPlaying,
    playbackSpeed,
    camera,
    autoLockedFromCamera,
    isDragging,
    overlays,
    autoOffsideLine,
    autoDangerZones,
    selectedPlayerId,
    selectedZoneId,
    studioTool,
    past,
    future,
    loadTactic,
    consumeForkedTacticIfAny,
    setPhase,
    setFrameIndex,
    nextFrame,
    prevFrame,
    togglePlay,
    setIsPlaying,
    setPlaybackSpeed,
    setCamera,
    restorePreviousCamera,
    toggleOverlay,
    setAutoOffsideLine,
    toggleAutoOffsideLine,
    toggleAutoDangerZones,
    setStudioTool,
    setSelectedPlayerId,
    setSelectedZoneId,
    startDragging,
    stopDragging,
    updateTacticTitle,
    updatePlayerPosition,
    updateBallPosition,
    updatePlayerMeta,
    applyFormation,
    addArrow,
    removeArrow,
    clearArrows,
    addFrame,
    deleteFrame,
    updateFrameMeta,
    updateOverlaysData,
    addCustomZone,
    updateCustomZone,
    removeCustomZone,
    undo,
    redo,
  } = useTacticStore();

  const [formationTeam, setFormationTeam] = useState<'home' | 'away'>('home');
  const [spaceControl, setSpaceControl] = useState<{
    home: number;
    away: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    kind: 'success' | 'warning' | 'error';
    text: string;
    sharePath?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Open Quick-Guide automatically once for first-time Studio visitors
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const seen = window.localStorage.getItem(GUIDE_SEEN_KEY);
      if (!seen) {
        setGuideOpen(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const handleCloseGuide = () => {
    setGuideOpen(false);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  // Hydrate Studio tactic on mount
  useEffect(() => {
    if (initialTactic) {
      loadTactic(initialTactic);
      return;
    }
    const hadFork = consumeForkedTacticIfAny();
    if (!hadFork) {
      loadTactic(createStarterStudioTactic());
    }
  }, [initialTactic, loadTactic, consumeForkedTacticIfAny]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.round(2100 / playbackSpeed);
    const timer = setInterval(() => {
      nextFrame();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, nextFrame]);

  // Keyboard shortcuts for Undo / Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const handleSpaceControl = useCallback((home: number, away: number) => {
    setSpaceControl((prev) =>
      prev && prev.home === home && prev.away === away ? prev : { home, away }
    );
  }, []);

  const frames = tactic.phases[activePhase];
  const currentFrame = frames[activeFrameIndex] ?? frames[0];
  const selectedPlayer =
    currentFrame?.players.find((p) => p.id === selectedPlayerId) ?? null;
  const customZones = (currentFrame?.overlaysData?.dangerZones ?? []).filter(
    (z) => z.isCustom && z.id
  );
  const selectedZone =
    customZones.find((z) => z.id === selectedZoneId) ?? null;

  const handleSaveAndShare = async () => {
    setSaving(true);
    setSaveMessage(null);
    setCopied(false);

    try {
      const payload = {
        ...tactic,
        defaultCamera: camera,
        defaultOverlays: (
          Object.entries(overlays) as Array<[keyof typeof overlays, boolean]>
        )
          .filter(([, active]) => active)
          .map(([key]) => key),
      };

      const res = await fetch('/api/tactics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        id?: string;
        slug?: string;
        error?: string;
        code?: string;
      };

      if (!res.ok) {
        if (data.code === 'MONGODB_NOT_CONFIGURED' || res.status === 503) {
          setSaveMessage({
            kind: 'warning',
            text:
              data.error ??
              'MongoDB is not configured yet. Add MONGODB_URI in .env.local to save & generate shareable /studio/[id] URLs.',
          });
        } else {
          setSaveMessage({
            kind: 'error',
            text: data.error ?? 'Failed to save tactic.',
          });
        }
        return;
      }

      const id = data.slug ?? data.id;
      if (id) {
        const sharePath = `/studio/${id}`;
        setSaveMessage({
          kind: 'success',
          text: 'Tactic saved! Your shareable link is ready:',
          sharePath,
        });
      }
    } catch {
      setSaveMessage({
        kind: 'error',
        text: 'Network error while saving tactic.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShareUrl = async (sharePath: string) => {
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${sharePath}`
        : sharePath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(tactic, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tactic.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'tactic'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!currentFrame) return null;

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar />

      {/* Studio Sub-Header: Title, Undo/Redo, Save & Share */}
      <div className="border-b border-white/[0.08] bg-panel/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-cyanAccent/40 bg-cyanAccent/10 px-2 font-mono text-[10px] font-bold uppercase tracking-wider text-cyanAccent">
              <Sparkles className="h-3 w-3" />
              Studio
            </span>
            {sharedId && (
              <span className="hidden rounded-md border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300 sm:inline-block">
                ID: {sharedId}
              </span>
            )}
            <input
              type="text"
              value={tactic.title}
              onChange={(e) => updateTacticTitle(e.target.value)}
              aria-label="Tactic title"
              placeholder="Name your tactical sequence..."
              className="min-w-[180px] flex-1 max-w-md rounded-lg border border-white/10 bg-obsidian/70 px-3 py-1.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-cyanAccent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Undo / Redo */}
            <div className="flex items-center rounded-lg border border-white/10 bg-obsidian/70 p-0.5">
              <button
                type="button"
                onClick={undo}
                disabled={past.length === 0}
                title="Undo (Ctrl+Z)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Undo</span>
              </button>
              <button
                type="button"
                onClick={redo}
                disabled={future.length === 0}
                title="Redo (Ctrl+Y)"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-35"
              >
                <Redo2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Redo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => loadTactic(createStarterStudioTactic())}
              title="Reset to clean starter board"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>

            <div className="group relative">
              <button
                type="button"
                onClick={handleExportJson}
                title="Download tactic data as a local backup file"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Export</span>
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute top-full right-0 z-30 mt-1.5 hidden w-56 rounded-lg border border-white/15 bg-panel/95 px-2.5 py-1.5 text-[11px] leading-snug text-slate-200 shadow-hud backdrop-blur-md group-hover:block group-focus-within:block"
              >
                Download tactic data as a local backup file
              </span>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              title="Open Studio Quick-Guide"
              className="inline-flex items-center rounded-lg border border-white/10 bg-obsidian/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyanAccent/40 hover:text-cyanAccent"
            >
              <span>? Guide</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndShare}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyanAccent px-3.5 py-1.5 text-xs font-bold text-obsidian shadow-cyanGlow transition hover:brightness-110 disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save & Share'}</span>
            </button>
          </div>
        </div>

        {/* Load / Save Status Banners */}
        {loadError && (
          <div className="mx-auto max-w-[1600px] px-4 pb-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amberAccent/40 bg-amberAccent/10 px-3.5 py-2 text-xs text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amberAccent" />
                <span>{loadError} — Loaded a fresh Studio board instead.</span>
              </div>
              <Link href="/studio" className="font-semibold underline">
                New Studio Board
              </Link>
            </div>
          </div>
        )}

        {saveMessage && (
          <div className="mx-auto max-w-[1600px] px-4 pb-2.5 sm:px-6">
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs ${
                saveMessage.kind === 'success'
                  ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                  : saveMessage.kind === 'warning'
                  ? 'border-amberAccent/40 bg-amberAccent/10 text-amber-200'
                  : 'border-crimsonAccent/40 bg-crimsonAccent/10 text-red-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <span>{saveMessage.text}</span>
                {saveMessage.sharePath && (
                  <code className="rounded bg-obsidian/80 px-2 py-0.5 font-mono text-cyanAccent">
                    {saveMessage.sharePath}
                  </code>
                )}
              </div>

              {saveMessage.sharePath && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyShareUrl(saveMessage.sharePath!)}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-obsidian/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-cyanAccent/50"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                  <Link
                    href={saveMessage.sharePath}
                    className="inline-flex items-center gap-1 rounded-md bg-cyanAccent px-2.5 py-1 text-[11px] font-bold text-obsidian"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MAIN STUDIO WORKSPACE */}
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-[1fr_340px]">
        {/* LEFT: PITCH CANVAS + TOP/BOTTOM HUD + TIMELINE */}
        <div className="flex flex-col gap-3">
          <TopPitchHud
            camera={camera}
            activePhase={activePhase}
            overlays={overlays}
            spaceControl={spaceControl}
            autoLockedFromCamera={autoLockedFromCamera}
            onCameraChange={setCamera}
            onRestoreCamera={restorePreviousCamera}
            onPhaseChange={setPhase}
            onToggleOverlay={toggleOverlay}
          />

          {/* Drawing Tools Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-panel/70 px-3 py-2 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                <MousePointer2 className="h-3 w-3 text-cyanAccent" />
                Tool
              </span>
              {TOOL_BUTTONS.map((tool) => {
                const active = studioTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setStudioTool(tool.id)}
                    title={tool.hint}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? tool.accent
                        : 'border-white/[0.06] bg-obsidian/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tool.label}
                  </button>
                );
              })}

              {currentFrame.arrows.length > 0 && (
                <button
                  type="button"
                  onClick={clearArrows}
                  className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-obsidian/70 px-2 py-1 text-[11px] text-slate-300 hover:border-crimsonAccent/50 hover:text-red-300"
                >
                  <Eraser className="h-3 w-3" />
                  <span>Clear Arrows ({currentFrame.arrows.length})</span>
                </button>
              )}
            </div>

            <span className="font-mono text-[10px] text-slate-400">
              {studioTool === 'move'
                ? 'Drag players/ball · Click zone to edit (auto-locks 2D)'
                : studioTool === 'zone'
                ? 'Click & drag on pitch to draw a custom zone'
                : studioTool === 'arrow-pass'
                ? 'Start on ball/carrier to bind pass · Click arrow to delete'
                : 'Start on a player to bind run/press · Click arrow to delete'}
            </span>
          </div>

          {/* Interactive Tactical Pitch */}
          <div className="flex items-center justify-center rounded-2xl border border-white/[0.06] bg-[#080C15] p-3 sm:p-5">
            <div className="w-full max-w-[920px]">
              <TacticalPitch
                frame={currentFrame}
                phase={activePhase}
                camera={camera}
                overlays={overlays}
                autoOffsideLine={autoOffsideLine}
                autoDangerZones={autoDangerZones}
                playbackSpeed={playbackSpeed}
                interactive
                studioTool={studioTool}
                selectedPlayerId={selectedPlayerId}
                selectedZoneId={selectedZoneId}
                isDragging={isDragging}
                onStartDrag={startDragging}
                onStopDrag={stopDragging}
                onMovePlayer={updatePlayerPosition}
                onMoveBall={updateBallPosition}
                onSelectPlayer={setSelectedPlayerId}
                onSelectZone={setSelectedZoneId}
                onAddArrow={addArrow}
                onRemoveArrow={removeArrow}
                onAddCustomZone={addCustomZone}
                onSpaceControlChange={handleSpaceControl}
              />
            </div>
          </div>

          {/* Playback & Frame Strip */}
          <BottomPlaybackHud
            frames={frames}
            activeFrameIndex={activeFrameIndex}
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
          />
        </div>

        {/* RIGHT: STUDIO INSPECTOR & FRAME TIMELINE PANEL */}
        <aside className="flex flex-col gap-4">
          {/* Frame Timeline Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-panel/85 p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-cyanAccent">
                Frame Timeline
              </h2>
              <button
                type="button"
                onClick={addFrame}
                className="inline-flex items-center gap-1 rounded-lg bg-cyanAccent px-2.5 py-1 text-xs font-bold text-obsidian hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Frame</span>
              </button>
            </div>

            <div className="flex max-h-44 flex-col gap-1.5 overflow-y-auto pr-1">
              {frames.map((frame, idx) => {
                const active = idx === activeFrameIndex;
                return (
                  <div
                    key={`${frame.stepId}-${idx}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition ${
                      active
                        ? 'border-cyanAccent/60 bg-cyanAccent/10'
                        : 'border-white/[0.06] bg-obsidian/60 hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setFrameIndex(idx);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          active
                            ? 'bg-cyanAccent text-obsidian'
                            : 'bg-panel text-slate-400'
                        }`}
                      >
                        F{idx + 1}
                      </span>
                      <span className="truncate text-xs font-medium text-white">
                        {frame.title}
                      </span>
                    </button>

                    {frames.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteFrame(idx)}
                        aria-label={`Delete frame ${idx + 1}`}
                        className="rounded p-1 text-slate-500 hover:bg-crimsonAccent/15 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Active Frame Narrative Metadata */}
            <div className="mt-3 space-y-2 border-t border-white/[0.08] pt-3">
              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Active Frame Title
                </span>
                <input
                  type="text"
                  value={currentFrame.title}
                  onChange={(e) =>
                    updateFrameMeta(activeFrameIndex, { title: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/10 bg-obsidian/75 px-2.5 py-1.5 text-xs text-white focus:border-cyanAccent focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Coaching Notes
                </span>
                <textarea
                  rows={2}
                  value={currentFrame.description}
                  onChange={(e) =>
                    updateFrameMeta(activeFrameIndex, {
                      description: e.target.value,
                    })
                  }
                  className="w-full resize-none rounded-lg border border-white/10 bg-obsidian/75 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyanAccent focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Formation Presets Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-panel/85 p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                Formation Presets
              </h2>
              <div className="flex rounded-lg border border-white/10 bg-obsidian/80 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setFormationTeam('home')}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    formationTeam === 'home'
                      ? 'bg-cyanAccent text-obsidian'
                      : 'text-slate-400'
                  }`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => setFormationTeam('away')}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    formationTeam === 'away'
                      ? 'bg-amberAccent text-obsidian'
                      : 'text-slate-400'
                  }`}
                >
                  Away
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {FORMATIONS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => applyFormation(fmt, formationTeam)}
                  className="rounded-xl border border-white/10 bg-obsidian/70 px-3 py-2 font-mono text-xs font-semibold text-slate-200 transition hover:border-cyanAccent/50 hover:text-cyanAccent"
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Player Inspector */}
          <div className="rounded-2xl border border-white/[0.08] bg-panel/85 p-4 backdrop-blur-md">
            <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
              Player Inspector
            </h2>

            {selectedPlayer ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-obsidian/70 px-3 py-2">
                  <span className="text-xs font-semibold text-white">
                    {selectedPlayer.team === 'home' ? 'Home Squad' : 'Away Squad'}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    X:{selectedPlayer.x.toFixed(1)} · Y:{selectedPlayer.y.toFixed(1)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                      Number
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={selectedPlayer.number}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          updatePlayerMeta(selectedPlayer.id, {
                            number: Math.max(1, Math.min(99, val)),
                          });
                        }
                      }}
                      className="w-full rounded-lg border border-white/10 bg-obsidian px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyanAccent focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                      Role
                    </span>
                    <input
                      type="text"
                      maxLength={8}
                      value={selectedPlayer.role}
                      onChange={(e) =>
                        updatePlayerMeta(selectedPlayer.id, {
                          role: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full rounded-lg border border-white/10 bg-obsidian px-2.5 py-1.5 font-mono text-xs uppercase text-white focus:border-cyanAccent focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Click or drag any player node on the pitch to customize their jersey
                number and tactical role.
              </p>
            )}

            {/* Overlay Fine-Tuning */}
            <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <Zap className="h-3 w-3 text-crimsonAccent" />
                  Offside Line
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleAutoOffsideLine}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold transition ${
                      autoOffsideLine
                        ? 'border-crimsonAccent/60 bg-crimsonAccent/15 text-red-200'
                        : 'border-white/15 bg-obsidian text-slate-400 hover:text-white'
                    }`}
                  >
                    {autoOffsideLine ? 'FIFA Auto' : 'Manual'}
                  </button>
                  <span className="font-mono text-[11px] text-red-300">
                    {autoOffsideLine
                      ? 'Live'
                      : `${currentFrame.overlaysData?.offsideLineX ?? 75}`}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={currentFrame.overlaysData?.offsideLineX ?? 75}
                onChange={(e) => {
                  if (autoOffsideLine) setAutoOffsideLine(false);
                  updateOverlaysData({ offsideLineX: Number(e.target.value) });
                }}
                className="w-full accent-crimsonAccent"
              />

              {/* Auto Danger Zones Switch */}
              <div className="flex items-center justify-between pt-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Auto Danger Zones
                </span>
                <button
                  type="button"
                  onClick={toggleAutoDangerZones}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                    autoDangerZones
                      ? 'border-cyanAccent/60 bg-cyanAccent/15 text-cyan-200'
                      : 'border-white/15 bg-obsidian text-slate-400 hover:text-white'
                  }`}
                >
                  {autoDangerZones ? 'Auto + Custom' : 'Manual Only'}
                </button>
              </div>
            </div>
          </div>

          {/* Custom Zone Inspector */}
          {(selectedZone || customZones.length > 0) && (
            <div className="rounded-2xl border border-white/[0.08] bg-panel/85 p-4 backdrop-blur-md">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                  Custom Zones ({customZones.length})
                </h2>
                {selectedZone?.id && (
                  <button
                    type="button"
                    onClick={() => removeCustomZone(selectedZone.id!)}
                    className="inline-flex items-center gap-1 rounded-md border border-crimsonAccent/40 bg-crimsonAccent/10 px-2 py-0.5 text-[11px] font-semibold text-red-300 hover:bg-crimsonAccent/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              {customZones.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {customZones.map((z) => {
                    const active = z.id === selectedZoneId;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => {
                          setSelectedPlayerId(null);
                          setSelectedZoneId(z.id ?? null);
                        }}
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                          active
                            ? 'border-white bg-white/15 text-white'
                            : 'border-white/10 bg-obsidian/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {z.label || 'CUSTOM ZONE'}
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedZone?.id ? (
                <div className="space-y-3 border-t border-white/[0.08] pt-3">
                  <label className="block">
                    <span className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                      Zone Label
                    </span>
                    <input
                      type="text"
                      maxLength={24}
                      value={selectedZone.label ?? ''}
                      onChange={(e) =>
                        updateCustomZone(selectedZone.id!, {
                          label: e.target.value.toUpperCase(),
                        })
                      }
                      className="w-full rounded-lg border border-white/10 bg-obsidian px-2.5 py-1.5 font-mono text-xs uppercase text-white focus:border-cyanAccent focus:outline-none"
                    />
                  </label>

                  <div className="flex flex-wrap gap-1">
                    {ZONE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          updateCustomZone(selectedZone.id!, { label: preset })
                        }
                        className="rounded border border-white/10 bg-obsidian/75 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 hover:border-cyanAccent/50 hover:text-cyanAccent"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div>
                    <span className="mb-1.5 block font-mono text-[10px] uppercase text-slate-400">
                      Zone Color
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ZONE_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            updateCustomZone(selectedZone.id!, { color: c.id })
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                            (selectedZone.color ?? 'cyan') === c.id
                              ? 'border-white bg-white/15 text-white'
                              : 'border-white/10 bg-obsidian/70 text-slate-400 hover:text-white'
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Click a custom zone on the pitch (in Move mode) or select one
                  above to edit its label or color.
                </p>
              )}
            </div>
          )}
        </aside>
      </div>

      <StudioGuideModal open={guideOpen} onClose={handleCloseGuide} />
    </div>
  );
};

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ArrowType,
  CameraPreset,
  DangerZoneRect,
  OverlayType,
  PlayerNode,
  TacticalArrow,
  TacticFrame,
  TacticPhase,
} from '@/types/tactics';
import type { StudioTool } from '@/store/useTacticStore';
import {
  computeDangerZones,
  computeOffsideState,
  resolvePossessingTeam,
} from '@/lib/tacticalAnalytics';
import { VoronoiCanvas } from './VoronoiCanvas';

interface TacticalPitchProps {
  frame: TacticFrame;
  phase?: TacticPhase;
  camera: CameraPreset;
  overlays: Record<OverlayType, boolean>;
  autoOffsideLine?: boolean;
  autoDangerZones?: boolean;
  playbackSpeed?: number;
  interactive?: boolean;
  studioTool?: StudioTool;
  selectedPlayerId?: string | null;
  selectedZoneId?: string | null;
  isDragging?: boolean;
  compact?: boolean;
  onStartDrag?: () => void;
  onStopDrag?: () => void;
  onMovePlayer?: (playerId: string, x: number, y: number) => void;
  onMoveBall?: (x: number, y: number) => void;
  onSelectPlayer?: (playerId: string | null) => void;
  onSelectZone?: (zoneId: string | null) => void;
  onAddArrow?: (arrow: TacticalArrow) => void;
  onRemoveArrow?: (arrowId: string) => void;
  onAddCustomZone?: (zone: DangerZoneRect) => void;
  onSpaceControlChange?: (homePct: number, awayPct: number) => void;
}

const CAMERA_TRANSFORMS: Record<
  CameraPreset,
  { pitchTransform: string; counterTransform: string }
> = {
  '2d': {
    pitchTransform: 'rotateX(0deg) rotateZ(0deg) scale(1)',
    counterTransform: 'rotateZ(0deg) rotateX(0deg)',
  },
  broadcast: {
    pitchTransform: 'rotateX(34deg) rotateZ(0deg) scale(0.93) translateY(-2%)',
    counterTransform: 'rotateZ(0deg) rotateX(-34deg)',
  },
  behindGoal: {
    pitchTransform: 'rotateX(46deg) rotateZ(90deg) scale(0.75)',
    counterTransform: 'rotateZ(-90deg) rotateX(-46deg)',
  },
  touchline: {
    pitchTransform: 'rotateX(42deg) rotateZ(-14deg) scale(0.87)',
    counterTransform: 'rotateZ(14deg) rotateX(-42deg)',
  },
};

function pitchAspectDistance(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.hypot((a.x - b.x) * 1.05, (a.y - b.y) * 0.68);
}

function resolveArrowSnapStart(
  coords: [number, number],
  arrowType: ArrowType,
  frame: TacticFrame,
  ballCarrierId: string | null
): { from: [number, number]; attachedEntityId?: string } {
  const clickPt = { x: coords[0], y: coords[1] };

  if (arrowType === 'pass') {
    const ballDist = pitchAspectDistance(frame.ball, clickPt);
    const carrier = ballCarrierId
      ? frame.players.find((p) => p.id === ballCarrierId)
      : undefined;
    const carrierDist = carrier
      ? pitchAspectDistance(carrier, clickPt)
      : Infinity;

    if (ballDist <= 4.8 || carrierDist <= 4.2) {
      return {
        from: [frame.ball.x, frame.ball.y],
        attachedEntityId: 'ball',
      };
    }
    return { from: coords };
  }

  // Run or Press arrows bind to the nearest player within snap radius
  let closestPlayer: PlayerNode | null = null;
  let minDist = 4.2;
  for (const player of frame.players) {
    const d = pitchAspectDistance(player, clickPt);
    if (d <= minDist) {
      minDist = d;
      closestPlayer = player;
    }
  }

  if (closestPlayer) {
    return {
      from: [closestPlayer.x, closestPlayer.y],
      attachedEntityId: closestPlayer.id,
    };
  }

  return { from: coords };
}

export const TacticalPitch: React.FC<TacticalPitchProps> = ({
  frame,
  phase = 'inPossession',
  camera,
  overlays,
  autoOffsideLine = true,
  autoDangerZones = true,
  playbackSpeed = 1,
  interactive = false,
  studioTool = 'move',
  selectedPlayerId = null,
  selectedZoneId = null,
  isDragging = false,
  compact = false,
  onStartDrag,
  onStopDrag,
  onMovePlayer,
  onMoveBall,
  onSelectPlayer,
  onSelectZone,
  onAddArrow,
  onRemoveArrow,
  onAddCustomZone,
  onSpaceControlChange,
}) => {
  const pitchRef = useRef<HTMLDivElement | null>(null);
  const dragTargetRef = useRef<
    { kind: 'player'; id: string } | { kind: 'ball' } | null
  >(null);
  const [draftArrow, setDraftArrow] = useState<{
    from: [number, number];
    to: [number, number];
    type: ArrowType;
    attachedEntityId?: string;
  } | null>(null);
  const [draftZone, setDraftZone] = useState<{
    start: [number, number];
    current: [number, number];
  } | null>(null);

  // Track previous coordinates for motion trails
  const prevPositionsRef = useRef<{
    players: Map<string, { x: number; y: number }>;
    ball: { x: number; y: number };
    stepKey: string;
  }>({
    players: new Map(),
    ball: frame.ball,
    stepKey: '',
  });
  const [trails, setTrails] = useState<
    Array<{ id: string; from: [number, number]; to: [number, number]; color: string }>
  >([]);

  useEffect(() => {
    const key = `${frame.stepId}-${frame.title}`;
    if (prevPositionsRef.current.stepKey === key) return;

    const nextTrails: Array<{
      id: string;
      from: [number, number];
      to: [number, number];
      color: string;
    }> = [];

    if (!isDragging && prevPositionsRef.current.players.size > 0) {
      frame.players.forEach((p) => {
        const prev = prevPositionsRef.current.players.get(p.id);
        if (!prev) return;
        const dist = Math.hypot(p.x - prev.x, p.y - prev.y);
        if (dist > 4.5) {
          nextTrails.push({
            id: `trail-${p.id}`,
            from: [prev.x, prev.y],
            to: [p.x, p.y],
            color: p.team === 'home' ? '#00E5FF' : '#F59E0B',
          });
        }
      });

      const ballPrev = prevPositionsRef.current.ball;
      const ballDist = Math.hypot(frame.ball.x - ballPrev.x, frame.ball.y - ballPrev.y);
      if (ballDist > 6) {
        nextTrails.push({
          id: 'trail-ball',
          from: [ballPrev.x, ballPrev.y],
          to: [frame.ball.x, frame.ball.y],
          color: '#FFFFFF',
        });
      }
    }

    const nextMap = new Map<string, { x: number; y: number }>();
    frame.players.forEach((p) => nextMap.set(p.id, { x: p.x, y: p.y }));
    prevPositionsRef.current = {
      players: nextMap,
      ball: frame.ball,
      stepKey: key,
    };

    setTrails(nextTrails);
    if (nextTrails.length > 0) {
      const timer = setTimeout(() => setTrails([]), Math.round(700 / playbackSpeed));
      return () => clearTimeout(timer);
    }
  }, [frame, isDragging, playbackSpeed]);

  const transitionMs = isDragging ? 0 : Math.round(620 / playbackSpeed);
  const cameraSpec = CAMERA_TRANSFORMS[camera];

  // Identify ball carrier for pulse ring
  const ballCarrierId = useMemo(() => {
    let closestId: string | null = null;
    let minDist = 6.5;
    for (const p of frame.players) {
      const d = Math.hypot(p.x - frame.ball.x, p.y - frame.ball.y);
      if (d < minDist) {
        minDist = d;
        closestId = p.id;
      }
    }
    return closestId;
  }, [frame.players, frame.ball]);

  const possessingTeam = useMemo(
    () => resolvePossessingTeam(frame.players, frame.ball, phase),
    [frame.players, frame.ball, phase]
  );

  const offsideAnalysis = useMemo(
    () =>
      computeOffsideState(
        frame.players,
        frame.ball,
        possessingTeam,
        autoOffsideLine ? undefined : frame.overlaysData?.offsideLineX
      ),
    [
      frame.players,
      frame.ball,
      possessingTeam,
      autoOffsideLine,
      frame.overlaysData?.offsideLineX,
    ]
  );

  const offsidePlayerSet = useMemo(
    () =>
      overlays.offsideLine
        ? new Set(offsideAnalysis.offsidePlayerIds)
        : new Set<string>(),
    [overlays.offsideLine, offsideAnalysis.offsidePlayerIds]
  );

  const analyzedDangerZones = useMemo(
    () =>
      overlays.dangerZones && autoDangerZones
        ? computeDangerZones(
            frame.players,
            frame.ball,
            frame.arrows,
            possessingTeam
          )
        : [],
    [
      overlays.dangerZones,
      autoDangerZones,
      frame.players,
      frame.ball,
      frame.arrows,
      possessingTeam,
    ]
  );

  const customDangerZones = useMemo(() => {
    if (!overlays.dangerZones) return [];
    return (frame.overlaysData?.dangerZones ?? []).filter((z) => z.isCustom);
  }, [overlays.dangerZones, frame.overlaysData?.dangerZones]);

  const clientToPitchCoords = useCallback((clientX: number, clientY: number): [number, number] => {
    const el = pitchRef.current;
    if (!el) return [50, 50];
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    return [
      Math.max(1, Math.min(99, Number(x.toFixed(2)))),
      Math.max(2, Math.min(98, Number(y.toFixed(2)))),
    ];
  }, []);

  const arrowModeType: ArrowType | null = useMemo(() => {
    if (studioTool === 'arrow-pass') return 'pass';
    if (studioTool === 'arrow-run') return 'run';
    if (studioTool === 'arrow-press') return 'press';
    return null;
  }, [studioTool]);

  const isDrawingMode = Boolean(arrowModeType) || studioTool === 'zone';

  const handlePitchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;

    if (studioTool === 'zone') {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onStartDrag?.();
      const coords = clientToPitchCoords(e.clientX, e.clientY);
      setDraftZone({ start: coords, current: coords });
      return;
    }

    if (arrowModeType) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onStartDrag?.();
      const coords = clientToPitchCoords(e.clientX, e.clientY);
      const snapped = resolveArrowSnapStart(
        coords,
        arrowModeType,
        frame,
        ballCarrierId
      );
      setDraftArrow({
        from: snapped.from,
        to: coords,
        type: arrowModeType,
        attachedEntityId: snapped.attachedEntityId,
      });
      return;
    }

    if (e.target === e.currentTarget) {
      onSelectPlayer?.(null);
      onSelectZone?.(null);
    }
  };

  const handlePitchPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;

    if (draftZone) {
      const coords = clientToPitchCoords(e.clientX, e.clientY);
      setDraftZone((prev) => (prev ? { ...prev, current: coords } : null));
      return;
    }

    if (draftArrow) {
      const coords = clientToPitchCoords(e.clientX, e.clientY);
      setDraftArrow((prev) => (prev ? { ...prev, to: coords } : null));
      return;
    }

    const target = dragTargetRef.current;
    if (!target) return;

    const [x, y] = clientToPitchCoords(e.clientX, e.clientY);
    if (target.kind === 'player') {
      onMovePlayer?.(target.id, x, y);
    } else if (target.kind === 'ball') {
      onMoveBall?.(x, y);
    }
  };

  const handlePitchPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;

    if (draftZone) {
      const x = Math.min(draftZone.start[0], draftZone.current[0]);
      const y = Math.min(draftZone.start[1], draftZone.current[1]);
      const w = Math.abs(draftZone.current[0] - draftZone.start[0]);
      const h = Math.abs(draftZone.current[1] - draftZone.start[1]);

      if (w >= 3 && h >= 3) {
        onAddCustomZone?.({
          id: `zone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x: Number(x.toFixed(2)),
          y: Number(y.toFixed(2)),
          w: Number(w.toFixed(2)),
          h: Number(h.toFixed(2)),
          label: 'TARGET ZONE',
          color: 'cyan',
          isCustom: true,
        });
      }

      setDraftZone(null);
      onStopDrag?.();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      return;
    }

    if (draftArrow) {
      const dist = Math.hypot(
        draftArrow.to[0] - draftArrow.from[0],
        draftArrow.to[1] - draftArrow.from[1]
      );
      if (dist > 2.5) {
        onAddArrow?.({
          id: `arr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          from: draftArrow.from,
          to: draftArrow.to,
          type: draftArrow.type,
          ...(draftArrow.attachedEntityId
            ? { attachedEntityId: draftArrow.attachedEntityId }
            : {}),
        });
      }
      setDraftArrow(null);
      onStopDrag?.();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      return;
    }

    if (dragTargetRef.current) {
      dragTargetRef.current = null;
      onStopDrag?.();
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handlePlayerPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    player: PlayerNode
  ) => {
    if (!interactive || isDrawingMode) return;
    e.stopPropagation();
    e.preventDefault();
    pitchRef.current?.setPointerCapture(e.pointerId);
    dragTargetRef.current = { kind: 'player', id: player.id };
    onSelectZone?.(null);
    onSelectPlayer?.(player.id);
    onStartDrag?.();
  };

  const handleBallPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || isDrawingMode) return;
    e.stopPropagation();
    e.preventDefault();
    pitchRef.current?.setPointerCapture(e.pointerId);
    dragTargetRef.current = { kind: 'ball' };
    onStartDrag?.();
  };

  const allArrows = draftArrow
    ? [...frame.arrows, { id: '__draft__', ...draftArrow }]
    : frame.arrows;

  return (
    <div
      className="relative flex w-full items-center justify-center overflow-visible select-none"
      style={{ perspective: '1250px' }}
    >
      {/* Stadium radial floodlight ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl opacity-70"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(0, 229, 255, 0.08) 0%, rgba(16, 185, 129, 0.05) 38%, transparent 72%)',
        }}
      />

      {/* 2.5D Transformable Pitch Stage */}
      <div
        ref={pitchRef}
        onPointerDown={handlePitchPointerDown}
        onPointerMove={handlePitchPointerMove}
        onPointerUp={handlePitchPointerUp}
        onPointerCancel={handlePitchPointerUp}
        className={`relative aspect-[105/68] w-full max-w-[1040px] rounded-xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.75)] ${
          interactive && isDrawingMode ? 'cursor-crosshair' : ''
        }`}
        style={{
          touchAction: interactive ? 'none' : 'auto',
          transformStyle: 'preserve-3d',
          transform: cameraSpec.pitchTransform,
          transition: isDragging
            ? 'none'
            : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
          backgroundColor: '#0B291E',
          backgroundImage: `
            radial-gradient(circle at 50% 50%, rgba(34, 197, 94, 0.11) 0%, rgba(11, 41, 30, 0.25) 55%, rgba(6, 22, 16, 0.85) 100%),
            repeating-linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.018) 0%,
              rgba(255, 255, 255, 0.018) 5%,
              rgba(0, 0, 0, 0.06) 5%,
              rgba(0, 0, 0, 0.06) 10%
            )
          `,
        }}
      >
        {/* Voronoi Space Control Canvas Layer */}
        <VoronoiCanvas
          players={frame.players}
          visible={overlays.voronoi}
          transitionDurationMs={isDragging ? 0 : transitionMs}
          onSpaceControlChange={onSpaceControlChange}
        />

        {/* Crisp SVG Pitch Lines + Overlays + Arrows */}
        <svg
          viewBox="0 0 105 68"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <defs>
            <marker
              id="arrowhead-pass"
              markerWidth="4.5"
              markerHeight="4.5"
              refX="3.6"
              refY="2.25"
              orient="auto"
            >
              <polygon points="0 0, 4.5 2.25, 0 4.5" fill="#00E5FF" />
            </marker>
            <marker
              id="arrowhead-run"
              markerWidth="4.5"
              markerHeight="4.5"
              refX="3.6"
              refY="2.25"
              orient="auto"
            >
              <polygon points="0 0, 4.5 2.25, 0 4.5" fill="#E2E8F0" />
            </marker>
            <marker
              id="arrowhead-press"
              markerWidth="5"
              markerHeight="5"
              refX="3.8"
              refY="2.5"
              orient="auto"
            >
              <polygon points="0 0, 5 2.5, 0 5" fill="#F59E0B" />
            </marker>
            <pattern
              id="dangerHatch"
              width="2.4"
              height="2.4"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="2.4"
                stroke="rgba(239, 68, 68, 0.35)"
                strokeWidth="0.6"
              />
            </pattern>
            <linearGradient id="dangerAttackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="dangerTurnoverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="dangerCrimsonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#B91C1C" stopOpacity="0.86" />
            </linearGradient>
          </defs>

          {/* Pitch Markings */}
          <g
            fill="none"
            stroke="rgba(255, 255, 255, 0.16)"
            strokeWidth="0.24"
          >
            {/* Outer touchlines & goal lines */}
            <rect x="2" y="2" width="101" height="64" rx="0.2" />
            {/* Halfway line */}
            <line x1="52.5" y1="2" x2="52.5" y2="66" />
            {/* Center circle & spot */}
            <circle cx="52.5" cy="34" r="9.15" />
            <circle cx="52.5" cy="34" r="0.35" fill="rgba(255, 255, 255, 0.28)" />

            {/* Left Penalty Area & 6-yard box */}
            <rect x="2" y="13.84" width="16.5" height="40.32" />
            <rect x="2" y="24.84" width="5.5" height="18.32" />
            <circle cx="13" cy="34" r="0.35" fill="rgba(255, 255, 255, 0.28)" />
            <path d="M 18.5 26.6 A 9.15 9.15 0 0 1 18.5 41.4" />
            {/* Left Goal Frame */}
            <rect
              x="0.5"
              y="30.34"
              width="1.5"
              height="7.32"
              stroke="rgba(255, 255, 255, 0.28)"
              fill="rgba(255, 255, 255, 0.04)"
            />

            {/* Right Penalty Area & 6-yard box */}
            <rect x="86.5" y="13.84" width="16.5" height="40.32" />
            <rect x="97.5" y="24.84" width="5.5" height="18.32" />
            <circle cx="92" cy="34" r="0.35" fill="rgba(255, 255, 255, 0.28)" />
            <path d="M 86.5 26.6 A 9.15 9.15 0 0 0 86.5 41.4" />
            {/* Right Goal Frame */}
            <rect
              x="103"
              y="30.34"
              width="1.5"
              height="7.32"
              stroke="rgba(255, 255, 255, 0.28)"
              fill="rgba(255, 255, 255, 0.04)"
            />

            {/* Corner Arcs */}
            <path d="M 2 3.2 A 1.2 1.2 0 0 0 3.2 2" />
            <path d="M 101.8 2 A 1.2 1.2 0 0 0 103 3.2" />
            <path d="M 2 64.8 A 1.2 1.2 0 0 1 3.2 66" />
            <path d="M 101.8 66 A 1.2 1.2 0 0 1 103 64.8" />
          </g>

          {/* Real-Time Context-Aware Danger Zones Overlay */}
          {overlays.dangerZones &&
            analyzedDangerZones.map((zone) => {
              const zx = (zone.x / 100) * 105;
              const zy = (zone.y / 100) * 68;
              const zw = (zone.w / 100) * 105;
              const zh = (zone.h / 100) * 68;

              const isTurnover = zone.category === 'turnover';
              const strokeColor = isTurnover ? '#F59E0B' : '#00E5FF';
              const accentStroke = '#EF4444';
              const zoneTransition = isDragging
                ? 'opacity 140ms ease, fill-opacity 140ms ease'
                : 'all 340ms cubic-bezier(0.22, 1, 0.36, 1)';

              return (
                <g
                  key={zone.id}
                  style={{ transition: zoneTransition }}
                  className={isTurnover ? 'animate-pulse' : ''}
                >
                  <rect
                    x={zx - 0.35}
                    y={zy - 0.35}
                    width={zw + 0.7}
                    height={zh + 0.7}
                    rx="1.4"
                    fill="none"
                    stroke={accentStroke}
                    strokeWidth="0.95"
                    strokeOpacity="0.24"
                    style={{ transition: zoneTransition }}
                  />
                  <rect
                    x={zx}
                    y={zy}
                    width={zw}
                    height={zh}
                    rx="1.1"
                    fill={
                      isTurnover
                        ? 'url(#dangerTurnoverGrad)'
                        : 'url(#dangerAttackGrad)'
                    }
                    fillOpacity="0.34"
                    stroke={strokeColor}
                    strokeWidth="0.38"
                    strokeOpacity="0.88"
                    style={{ transition: zoneTransition }}
                  />
                  <rect
                    x={zx}
                    y={zy}
                    width={zw}
                    height={zh}
                    rx="1.1"
                    fill="url(#dangerHatch)"
                    fillOpacity="0.65"
                    style={{ transition: zoneTransition }}
                  />
                </g>
              );
            })}

          {/* Custom Manual Danger Zones Overlay */}
          {overlays.dangerZones &&
            customDangerZones.map((zone, idx) => {
              const zx = (zone.x / 100) * 105;
              const zy = (zone.y / 100) * 68;
              const zw = (zone.w / 100) * 105;
              const zh = (zone.h / 100) * 68;
              const zId = zone.id ?? `custom-zone-${idx}`;
              const isSelected = selectedZoneId === zId;
              const color = zone.color ?? 'cyan';
              const strokeColor =
                color === 'amber'
                  ? '#F59E0B'
                  : color === 'crimson'
                  ? '#EF4444'
                  : '#00E5FF';
              const fillGrad =
                color === 'amber'
                  ? 'url(#dangerTurnoverGrad)'
                  : color === 'crimson'
                  ? 'url(#dangerCrimsonGrad)'
                  : 'url(#dangerAttackGrad)';

              return (
                <g
                  key={zId}
                  className={
                    interactive && !isDrawingMode
                      ? 'pointer-events-auto cursor-pointer'
                      : ''
                  }
                  onClick={(e) => {
                    if (!interactive || isDrawingMode || !zone.id) return;
                    e.stopPropagation();
                    onSelectPlayer?.(null);
                    onSelectZone?.(zone.id);
                  }}
                >
                  <rect
                    x={zx}
                    y={zy}
                    width={zw}
                    height={zh}
                    rx="1.1"
                    fill={fillGrad}
                    fillOpacity="0.34"
                    stroke={isSelected ? '#FFFFFF' : strokeColor}
                    strokeWidth={isSelected ? '0.6' : '0.42'}
                    strokeOpacity="0.95"
                  />
                  <rect
                    x={zx}
                    y={zy}
                    width={zw}
                    height={zh}
                    rx="1.1"
                    fill="url(#dangerHatch)"
                    fillOpacity="0.65"
                  />
                </g>
              );
            })}

          {/* Draft Zone Preview while Dragging */}
          {draftZone && (
            <rect
              x={(Math.min(draftZone.start[0], draftZone.current[0]) / 100) * 105}
              y={(Math.min(draftZone.start[1], draftZone.current[1]) / 100) * 68}
              width={
                (Math.abs(draftZone.current[0] - draftZone.start[0]) / 100) * 105
              }
              height={
                (Math.abs(draftZone.current[1] - draftZone.start[1]) / 100) * 68
              }
              rx="1.1"
              fill="rgba(0, 229, 255, 0.22)"
              stroke="#00E5FF"
              strokeWidth="0.48"
              strokeDasharray="1.4 0.9"
            />
          )}

          {/* Dynamic FIFA Offside Line Overlay */}
          {overlays.offsideLine && (
            <g
              style={{
                transform: `translateX(${(offsideAnalysis.offsideLineX / 100) * 105}px)`,
                transition: isDragging
                  ? 'none'
                  : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            >
              <line
                x1="0"
                y1="2"
                x2="0"
                y2="66"
                stroke="#EF4444"
                strokeWidth="0.48"
                strokeDasharray="1.3 0.9"
              />
              <line
                x1="0"
                y1="2"
                x2="0"
                y2="66"
                stroke="#EF4444"
                strokeWidth="1.8"
                strokeOpacity="0.18"
              />
              {!compact && (
                <g transform="translate(0, 4.2)">
                  <rect
                    x="-6.2"
                    y="-1.5"
                    width="12.4"
                    height="2.6"
                    rx="0.6"
                    fill="rgba(239, 68, 68, 0.9)"
                  />
                  <text
                    x="0"
                    y="0.3"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="1.5"
                    fontWeight="700"
                    letterSpacing="0.15"
                  >
                    OFFSIDE LINE
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Motion Trails on Fast Frame Transitions */}
          {trails.map((trail) => (
            <line
              key={trail.id}
              x1={(trail.from[0] / 100) * 105}
              y1={(trail.from[1] / 100) * 68}
              x2={(trail.to[0] / 100) * 105}
              y2={(trail.to[1] / 100) * 68}
              stroke={trail.color}
              strokeWidth="0.45"
              strokeOpacity="0.38"
              strokeLinecap="round"
              strokeDasharray="0.9 0.9"
            />
          ))}

          {/* Tactical Arrows */}
          {allArrows.map((arrow) => {
            const x1 = (arrow.from[0] / 100) * 105;
            const y1 = (arrow.from[1] / 100) * 68;
            const x2 = (arrow.to[0] / 100) * 105;
            const y2 = (arrow.to[1] / 100) * 68;

            const isPass = arrow.type === 'pass';
            const isPress = arrow.type === 'press';
            const stroke = isPass ? '#00E5FF' : isPress ? '#F59E0B' : '#E2E8F0';
            const markerEnd = isPass
              ? 'url(#arrowhead-pass)'
              : isPress
              ? 'url(#arrowhead-press)'
              : 'url(#arrowhead-run)';

            return (
              <g
                key={arrow.id}
                className={
                  interactive && arrow.id !== '__draft__'
                    ? 'pointer-events-auto cursor-pointer'
                    : ''
                }
                onClick={(e) => {
                  if (!interactive || arrow.id === '__draft__') return;
                  e.stopPropagation();
                  onRemoveArrow?.(arrow.id);
                }}
              >
                {isPress && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#F59E0B"
                    strokeWidth="1.5"
                    strokeOpacity="0.22"
                    strokeLinecap="round"
                  />
                )}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={stroke}
                  strokeWidth={isPress ? '0.62' : '0.48'}
                  strokeDasharray={isPass ? '1.4 0.9' : undefined}
                  strokeLinecap="round"
                  markerEnd={markerEnd}
                />
                {arrow.attachedEntityId && (
                  <circle
                    cx={x1}
                    cy={y1}
                    r={arrow.id === '__draft__' ? '1.1' : '0.65'}
                    fill={stroke}
                    fillOpacity={arrow.id === '__draft__' ? '0.9' : '0.75'}
                  />
                )}
                {interactive && arrow.id !== '__draft__' && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="transparent"
                    strokeWidth="2.8"
                  />
                )}
              </g>
            );
          })}
        </svg>

        {/* Players Layer — GPU-accelerated transform: translate3d(x%, y%, 0) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Danger Zone Micro-Labels (counter-rotated to stay upright in 2.5D) */}
          {overlays.dangerZones &&
            !compact &&
            analyzedDangerZones.map((zone) => {
              const cx = zone.x + zone.w / 2;
              const cy = Math.max(4, zone.y + 3.2);
              const isTurnover = zone.category === 'turnover';

              return (
                <div
                  key={`label-${zone.id}`}
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    transform: `translate3d(${cx}%, ${cy}%, 0)`,
                    transition: isDragging
                      ? 'none'
                      : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                  }}
                >
                  <div
                    className={`pointer-events-none absolute top-0 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[8px] sm:text-[9px] font-bold tracking-wider shadow-md backdrop-blur-sm ${
                      isTurnover
                        ? 'border-amberAccent/75 bg-red-950/90 text-amber-200'
                        : 'border-cyanAccent/70 bg-obsidian/90 text-cyan-200'
                    }`}
                    style={{
                      transform: `translate(-50%, -50%) ${cameraSpec.counterTransform}`,
                      transition: isDragging
                        ? 'none'
                        : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isTurnover
                          ? 'bg-amberAccent animate-ping'
                          : 'bg-crimsonAccent animate-pulse'
                      }`}
                    />
                    <span>{zone.label}</span>
                  </div>
                </div>
              );
            })}

          {/* Custom Zone Micro-Labels */}
          {overlays.dangerZones &&
            !compact &&
            customDangerZones.map((zone, idx) => {
              const cx = zone.x + zone.w / 2;
              const cy = Math.max(4, zone.y + 3.2);
              const zId = zone.id ?? `custom-zone-${idx}`;
              const color = zone.color ?? 'cyan';
              const isSelected = selectedZoneId === zId;

              return (
                <div
                  key={`custom-label-${zId}`}
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    transform: `translate3d(${cx}%, ${cy}%, 0)`,
                    transition: isDragging
                      ? 'none'
                      : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                  }}
                >
                  <div
                    className={`pointer-events-none absolute top-0 left-0 inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[8px] sm:text-[9px] font-bold tracking-wider shadow-md backdrop-blur-sm ${
                      isSelected
                        ? 'border-white bg-obsidian/95 text-white'
                        : color === 'amber'
                        ? 'border-amberAccent/75 bg-amber-950/90 text-amber-200'
                        : color === 'crimson'
                        ? 'border-crimsonAccent/80 bg-red-950/90 text-red-200'
                        : 'border-cyanAccent/75 bg-obsidian/90 text-cyan-200'
                    }`}
                    style={{
                      transform: `translate(-50%, -50%) ${cameraSpec.counterTransform}`,
                      transition: isDragging
                        ? 'none'
                        : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        color === 'amber'
                          ? 'bg-amberAccent'
                          : color === 'crimson'
                          ? 'bg-crimsonAccent'
                          : 'bg-cyanAccent'
                      }`}
                    />
                    <span>{zone.label || 'CUSTOM ZONE'}</span>
                  </div>
                </div>
              );
            })}

          {frame.players.map((player) => {
            const isHome = player.team === 'home';
            const isCarrier = player.id === ballCarrierId;
            const isSelected = player.id === selectedPlayerId;
            const isArrowSnapped = draftArrow?.attachedEntityId === player.id;
            const isOffside = offsidePlayerSet.has(player.id);

            return (
              <div
                key={player.id}
                className="pointer-events-none absolute inset-0"
                style={{
                  willChange: 'transform',
                  transform: `translate3d(${player.x}%, ${player.y}%, 0)`,
                  transition:
                    transitionMs === 0
                      ? 'none'
                      : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => handlePlayerPointerDown(e, player)}
                  aria-label={`${player.team} player ${player.number} ${player.role}`}
                  className={`group pointer-events-auto absolute top-0 left-0 flex flex-col items-center focus:outline-none ${
                    interactive && !isDrawingMode
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-default'
                  }`}
                  style={{
                    transform: `translate(-50%, -50%) ${cameraSpec.counterTransform}`,
                    transition: isDragging
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {/* Ball Carrier Pulse Ring */}
                  {isCarrier && !compact && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-1/2 left-1/2 -z-10 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full animate-ping ${
                        isHome ? 'bg-cyanAccent/35' : 'bg-amberAccent/35'
                      }`}
                    />
                  )}

                  {/* Offside Warning Ring */}
                  {isOffside && !compact && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-1/2 -z-10 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-crimsonAccent bg-crimsonAccent/20 shadow-[0_0_16px_rgba(239,68,68,0.75)] animate-pulse"
                    />
                  )}

                  {/* Arrow Snap Highlight Ring */}
                  {isArrowSnapped && !compact && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-1/2 left-1/2 -z-10 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 animate-pulse ${
                        draftArrow?.type === 'press'
                          ? 'border-amberAccent bg-amberAccent/20'
                          : 'border-cyanAccent bg-cyanAccent/20'
                      }`}
                    />
                  )}

                  {/* Player Disc */}
                  <span
                    className={`relative flex items-center justify-center rounded-full font-mono font-bold shadow-lg transition-shadow ${
                      compact
                        ? 'h-4 w-4 text-[8px] border'
                        : 'h-7 w-7 sm:h-8 sm:w-8 text-[11px] sm:text-xs border-2'
                    } ${
                      isHome
                        ? 'border-cyanAccent bg-[#0A2533]/95 text-cyanAccent shadow-[0_0_14px_rgba(0,229,255,0.45)]'
                        : 'border-amberAccent bg-[#2D1D09]/95 text-amberAccent shadow-[0_0_14px_rgba(245,158,11,0.4)]'
                    } ${
                      isSelected
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-obsidian'
                        : ''
                    }`}
                  >
                    {player.number}
                  </span>

                  {/* Role Badge */}
                  {!compact && (
                    <span className="mt-0.5 rounded bg-obsidian/80 px-1 py-px font-mono text-[8px] font-semibold tracking-wider text-slate-200 border border-white/10 backdrop-blur-sm">
                      {player.role}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Ball Node — GPU-accelerated transform: translate3d(x%, y%, 0) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              willChange: 'transform',
              transform: `translate3d(${frame.ball.x}%, ${frame.ball.y}%, 0)`,
              transition:
                transitionMs === 0
                  ? 'none'
                  : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
          >
            <div
              onPointerDown={handleBallPointerDown}
              role={interactive ? 'button' : undefined}
              aria-label="Football"
              className={`pointer-events-auto absolute top-0 left-0 flex items-center justify-center ${
                interactive && !isDrawingMode
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'pointer-events-none'
              }`}
              style={{
                transform: `translate(-50%, -50%) ${cameraSpec.counterTransform}`,
                transition: isDragging
                  ? 'none'
                  : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <span
                className={`block rounded-full border border-white/90 bg-white shadow-[0_0_16px_rgba(255,255,255,0.9)] ${
                  compact ? 'h-2.5 w-2.5' : 'h-4 w-4'
                } ${
                  draftArrow?.attachedEntityId === 'ball'
                    ? 'ring-4 ring-cyanAccent/75'
                    : ''
                }`}
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 35% 35%, #ffffff 0%, #cbd5e1 65%, #475569 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

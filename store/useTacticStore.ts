'use client';

import { create } from 'zustand';
import type {
  CameraPreset,
  DangerZoneRect,
  OverlayType,
  PlayerNode,
  TacticalArrow,
  TacticDocument,
  TacticFrame,
  TacticPhase,
} from '@/types/tactics';
import {
  buildFormationPlayers,
  createStarterStudioTactic,
  type FormationKey,
} from '@/data/formations';

export type StudioTool =
  | 'move'
  | 'arrow-pass'
  | 'arrow-run'
  | 'arrow-press'
  | 'zone';

const FORK_STORAGE_KEY = 'tpe_forked_tactic_v1';

function cloneTactic(tactic: TacticDocument): TacticDocument {
  return JSON.parse(JSON.stringify(tactic)) as TacticDocument;
}

function overlaysToRecord(list: OverlayType[]): Record<OverlayType, boolean> {
  return {
    offsideLine: list.includes('offsideLine'),
    voronoi: list.includes('voronoi'),
    dangerZones: list.includes('dangerZones'),
  };
}

interface TacticStoreState {
  tactic: TacticDocument;
  activePhase: TacticPhase;
  activeFrameIndex: number;
  isPlaying: boolean;
  playbackSpeed: 0.5 | 1 | 1.5;
  camera: CameraPreset;
  autoLockedFromCamera: CameraPreset | null;
  isDragging: boolean;
  overlays: Record<OverlayType, boolean>;
  autoOffsideLine: boolean;
  autoDangerZones: boolean;
  selectedPlayerId: string | null;
  selectedZoneId: string | null;
  studioTool: StudioTool;
  past: TacticDocument[];
  future: TacticDocument[];
  dragSnapshot: TacticDocument | null;

  // Load & Fork
  loadTactic: (tactic: TacticDocument, initialPhase?: TacticPhase) => void;
  consumeForkedTacticIfAny: () => boolean;
  forkToStudio: (tactic: TacticDocument) => void;

  // Playback & View Controls
  setPhase: (phase: TacticPhase) => void;
  setFrameIndex: (index: number) => void;
  nextFrame: () => void;
  prevFrame: () => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setPlaybackSpeed: (speed: 0.5 | 1 | 1.5) => void;
  setCamera: (camera: CameraPreset) => void;
  restorePreviousCamera: () => void;
  toggleOverlay: (overlay: OverlayType) => void;
  setAutoOffsideLine: (auto: boolean) => void;
  toggleAutoOffsideLine: () => void;
  setAutoDangerZones: (auto: boolean) => void;
  toggleAutoDangerZones: () => void;

  // Studio Tools & Dragging
  setStudioTool: (tool: StudioTool) => void;
  setSelectedPlayerId: (id: string | null) => void;
  setSelectedZoneId: (id: string | null) => void;
  startDragging: () => void;
  stopDragging: () => void;

  // Studio Edits
  updateTacticTitle: (title: string) => void;
  updatePlayerPosition: (playerId: string, x: number, y: number) => void;
  updateBallPosition: (x: number, y: number) => void;
  updatePlayerMeta: (
    playerId: string,
    patch: Partial<Pick<PlayerNode, 'number' | 'role' | 'team'>>
  ) => void;
  applyFormation: (formation: FormationKey, team: 'home' | 'away') => void;
  addArrow: (arrow: TacticalArrow) => void;
  removeArrow: (arrowId: string) => void;
  clearArrows: () => void;
  addFrame: () => void;
  deleteFrame: (index: number) => void;
  updateFrameMeta: (
    index: number,
    patch: Partial<Pick<TacticFrame, 'title' | 'description'>>
  ) => void;
  updateOverlaysData: (
    data: Partial<NonNullable<TacticFrame['overlaysData']>>
  ) => void;
  addCustomZone: (zone: DangerZoneRect) => void;
  updateCustomZone: (
    zoneId: string,
    patch: Partial<Pick<DangerZoneRect, 'label' | 'color' | 'x' | 'y' | 'w' | 'h'>>
  ) => void;
  removeCustomZone: (zoneId: string) => void;

  // History
  undo: () => void;
  redo: () => void;
}

const initialTactic = createStarterStudioTactic();

function pushPast(past: TacticDocument[], current: TacticDocument): TacticDocument[] {
  const next = [...past, cloneTactic(current)];
  return next.length > 40 ? next.slice(next.length - 40) : next;
}

function updateActiveFrame(
  tactic: TacticDocument,
  phase: TacticPhase,
  frameIndex: number,
  updater: (frame: TacticFrame) => TacticFrame
): TacticDocument {
  const frames = tactic.phases[phase];
  if (!frames[frameIndex]) return tactic;
  const nextFrames = frames.map((frame, idx) =>
    idx === frameIndex ? updater(frame) : frame
  );
  return {
    ...tactic,
    phases: {
      ...tactic.phases,
      [phase]: nextFrames,
    },
  };
}

function updatePhaseFrames(
  tactic: TacticDocument,
  phase: TacticPhase,
  updater: (frames: TacticFrame[]) => TacticFrame[]
): TacticDocument {
  return {
    ...tactic,
    phases: {
      ...tactic.phases,
      [phase]: updater(tactic.phases[phase]),
    },
  };
}

function applyEntityPositionToFrame(
  frame: TacticFrame,
  entityId: string,
  x: number,
  y: number
): TacticFrame {
  if (entityId === 'ball') {
    return { ...frame, ball: { x, y } };
  }
  return {
    ...frame,
    players: frame.players.map((p) =>
      p.id === entityId ? { ...p, x, y } : p
    ),
  };
}

function getEntityPositionFromFrame(
  frame: TacticFrame,
  entityId: string
): [number, number] | null {
  if (entityId === 'ball') {
    return [frame.ball.x, frame.ball.y];
  }
  const player = frame.players.find((p) => p.id === entityId);
  return player ? [player.x, player.y] : null;
}

function syncEntityMoveAcrossFrames(
  frames: TacticFrame[],
  activeIdx: number,
  entityId: string,
  x: number,
  y: number
): TacticFrame[] {
  return frames.map((frame, idx) => {
    // Active frame N: move entity + keep outgoing bound arrows anchored at start
    if (idx === activeIdx) {
      const moved = applyEntityPositionToFrame(frame, entityId, x, y);
      return {
        ...moved,
        arrows: moved.arrows.map((arrow) =>
          arrow.attachedEntityId === entityId
            ? { ...arrow, from: [x, y] }
            : arrow
        ),
      };
    }

    // Previous frame N-1: reverse-sync matching bound arrow destination to (x, y)
    if (idx === activeIdx - 1) {
      return {
        ...frame,
        arrows: frame.arrows.map((arrow) =>
          arrow.attachedEntityId === entityId
            ? { ...arrow, to: [x, y] }
            : arrow
        ),
      };
    }

    return frame;
  });
}

export const useTacticStore = create<TacticStoreState>((set, get) => ({
  tactic: initialTactic,
  activePhase: 'inPossession',
  activeFrameIndex: 0,
  isPlaying: false,
  playbackSpeed: 1,
  camera: initialTactic.defaultCamera,
  autoLockedFromCamera: null,
  isDragging: false,
  overlays: overlaysToRecord(initialTactic.defaultOverlays),
  autoOffsideLine: true,
  autoDangerZones: true,
  selectedPlayerId: null,
  selectedZoneId: null,
  studioTool: 'move',
  past: [],
  future: [],
  dragSnapshot: null,

  loadTactic: (tactic, initialPhase) => {
    const cloned = cloneTactic(tactic);
    const preferredPhase: TacticPhase =
      initialPhase ??
      (cloned.phases.outOfPossession.length > cloned.phases.inPossession.length
        ? 'outOfPossession'
        : 'inPossession');

    set({
      tactic: cloned,
      activePhase: preferredPhase,
      activeFrameIndex: 0,
      isPlaying: false,
      camera: cloned.defaultCamera ?? '2d',
      autoLockedFromCamera: null,
      isDragging: false,
      overlays: overlaysToRecord(cloned.defaultOverlays ?? []),
      autoOffsideLine: true,
      autoDangerZones: true,
      selectedPlayerId: null,
      selectedZoneId: null,
      past: [],
      future: [],
      dragSnapshot: null,
    });
  },

  consumeForkedTacticIfAny: () => {
    if (typeof window === 'undefined') return false;
    try {
      const raw = window.sessionStorage.getItem(FORK_STORAGE_KEY);
      if (!raw) return false;
      window.sessionStorage.removeItem(FORK_STORAGE_KEY);
      const parsed = JSON.parse(raw) as TacticDocument;
      get().loadTactic(parsed);
      return true;
    } catch {
      return false;
    }
  },

  forkToStudio: (tactic) => {
    const forked: TacticDocument = {
      ...cloneTactic(tactic),
      slug: 'studio-remix',
      title: `${tactic.title} (Remix)`,
      isCurated: false,
      defaultCamera: '2d',
    };
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(FORK_STORAGE_KEY, JSON.stringify(forked));
      } catch {
        // Ignore storage quota issues; store state is also set directly.
      }
    }
    get().loadTactic(forked, get().activePhase);
  },

  setPhase: (phase) =>
    set((state) => {
      const frames = state.tactic.phases[phase];
      const clampedIndex = Math.min(state.activeFrameIndex, Math.max(0, frames.length - 1));
      return {
        activePhase: phase,
        activeFrameIndex: clampedIndex,
        isPlaying: false,
      };
    }),

  setFrameIndex: (index) =>
    set((state) => {
      const len = state.tactic.phases[state.activePhase].length;
      if (len === 0) return { activeFrameIndex: 0 };
      const clamped = Math.max(0, Math.min(index, len - 1));
      return { activeFrameIndex: clamped };
    }),

  nextFrame: () =>
    set((state) => {
      const len = state.tactic.phases[state.activePhase].length;
      if (len <= 1) return { isPlaying: false };
      const nextIdx = (state.activeFrameIndex + 1) % len;
      return { activeFrameIndex: nextIdx };
    }),

  prevFrame: () =>
    set((state) => {
      const len = state.tactic.phases[state.activePhase].length;
      if (len <= 1) return state;
      const prevIdx = (state.activeFrameIndex - 1 + len) % len;
      return { activeFrameIndex: prevIdx };
    }),

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

  setCamera: (camera) => set({ camera, autoLockedFromCamera: null }),
  restorePreviousCamera: () =>
    set((state) =>
      state.autoLockedFromCamera
        ? { camera: state.autoLockedFromCamera, autoLockedFromCamera: null }
        : state
    ),

  toggleOverlay: (overlay) =>
    set((state) => ({
      overlays: {
        ...state.overlays,
        [overlay]: !state.overlays[overlay],
      },
    })),

  setAutoOffsideLine: (autoOffsideLine) => set({ autoOffsideLine }),
  toggleAutoOffsideLine: () =>
    set((state) => ({ autoOffsideLine: !state.autoOffsideLine })),
  setAutoDangerZones: (autoDangerZones) => set({ autoDangerZones }),
  toggleAutoDangerZones: () =>
    set((state) => ({ autoDangerZones: !state.autoDangerZones })),

  setStudioTool: (studioTool) => set({ studioTool }),
  setSelectedPlayerId: (selectedPlayerId) => set({ selectedPlayerId }),
  setSelectedZoneId: (selectedZoneId) => set({ selectedZoneId }),

  startDragging: () =>
    set((state) => {
      const shouldAutoLock = state.camera !== '2d';
      return {
        isDragging: true,
        isPlaying: false,
        camera: '2d',
        autoLockedFromCamera: shouldAutoLock
          ? state.camera
          : state.autoLockedFromCamera,
        dragSnapshot: cloneTactic(state.tactic),
      };
    }),

  stopDragging: () =>
    set((state) => {
      if (!state.dragSnapshot) {
        return { isDragging: false };
      }
      const changed =
        JSON.stringify(state.dragSnapshot) !== JSON.stringify(state.tactic);
      return {
        isDragging: false,
        dragSnapshot: null,
        past: changed ? pushPast(state.past, state.dragSnapshot) : state.past,
        future: changed ? [] : state.future,
      };
    }),

  updateTacticTitle: (title) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: { ...state.tactic, title },
    })),

  updatePlayerPosition: (playerId, x, y) =>
    set((state) => {
      const clampedX = Math.max(1, Math.min(99, Number(x.toFixed(2))));
      const clampedY = Math.max(2, Math.min(98, Number(y.toFixed(2))));
      return {
        tactic: updatePhaseFrames(state.tactic, state.activePhase, (frames) =>
          syncEntityMoveAcrossFrames(
            frames,
            state.activeFrameIndex,
            playerId,
            clampedX,
            clampedY
          )
        ),
      };
    }),

  updateBallPosition: (x, y) =>
    set((state) => {
      const clampedX = Math.max(0.5, Math.min(99.5, Number(x.toFixed(2))));
      const clampedY = Math.max(1, Math.min(99, Number(y.toFixed(2))));
      return {
        tactic: updatePhaseFrames(state.tactic, state.activePhase, (frames) =>
          syncEntityMoveAcrossFrames(
            frames,
            state.activeFrameIndex,
            'ball',
            clampedX,
            clampedY
          )
        ),
      };
    }),

  updatePlayerMeta: (playerId, patch) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updateActiveFrame(
        state.tactic,
        state.activePhase,
        state.activeFrameIndex,
        (frame) => ({
          ...frame,
          players: frame.players.map((p) =>
            p.id === playerId ? { ...p, ...patch } : p
          ),
        })
      ),
    })),

  applyFormation: (formation, team) =>
    set((state) => {
      const replacement = buildFormationPlayers(formation, team);
      return {
        past: pushPast(state.past, state.tactic),
        future: [],
        tactic: updateActiveFrame(
          state.tactic,
          state.activePhase,
          state.activeFrameIndex,
          (frame) => {
            const otherTeam = frame.players.filter((p) => p.team !== team);
            return {
              ...frame,
              players:
                team === 'home'
                  ? [...replacement, ...otherTeam]
                  : [...otherTeam, ...replacement],
            };
          }
        ),
      };
    }),

  addArrow: (arrow) =>
    set((state) => {
      const shouldPushHistory = !state.dragSnapshot;
      return {
        past: shouldPushHistory ? pushPast(state.past, state.tactic) : state.past,
        future: shouldPushHistory ? [] : state.future,
        tactic: updatePhaseFrames(state.tactic, state.activePhase, (frames) => {
          const idx = state.activeFrameIndex;
          if (!frames[idx]) return frames;

          return frames.map((frame, frameIdx) => {
            if (frameIdx === idx) {
              // Replace any prior arrow bound to the same entity in this frame
              const filteredArrows = arrow.attachedEntityId
                ? frame.arrows.filter(
                    (a) => a.attachedEntityId !== arrow.attachedEntityId
                  )
                : frame.arrows;
              return {
                ...frame,
                arrows: [...filteredArrows, arrow],
              };
            }

            // Live forward sync: update attached entity in Frame N+1
            if (frameIdx === idx + 1 && arrow.attachedEntityId) {
              return applyEntityPositionToFrame(
                frame,
                arrow.attachedEntityId,
                arrow.to[0],
                arrow.to[1]
              );
            }

            return frame;
          });
        }),
      };
    }),

  removeArrow: (arrowId) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updatePhaseFrames(state.tactic, state.activePhase, (frames) => {
        const idx = state.activeFrameIndex;
        const current = frames[idx];
        if (!current) return frames;
        const removed = current.arrows.find((a) => a.id === arrowId);

        return frames.map((frame, frameIdx) => {
          if (frameIdx === idx) {
            return {
              ...frame,
              arrows: frame.arrows.filter((a) => a.id !== arrowId),
            };
          }
          if (frameIdx === idx + 1 && removed?.attachedEntityId) {
            const origin = getEntityPositionFromFrame(
              current,
              removed.attachedEntityId
            );
            if (origin) {
              return applyEntityPositionToFrame(
                frame,
                removed.attachedEntityId,
                origin[0],
                origin[1]
              );
            }
          }
          return frame;
        });
      }),
    })),

  clearArrows: () =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updatePhaseFrames(state.tactic, state.activePhase, (frames) => {
        const idx = state.activeFrameIndex;
        const current = frames[idx];
        if (!current) return frames;
        const boundArrows = current.arrows.filter((a) => a.attachedEntityId);

        return frames.map((frame, frameIdx) => {
          if (frameIdx === idx) {
            return { ...frame, arrows: [] };
          }
          if (frameIdx === idx + 1 && boundArrows.length > 0) {
            let nextFrame = frame;
            for (const arrow of boundArrows) {
              if (!arrow.attachedEntityId) continue;
              const origin = getEntityPositionFromFrame(
                current,
                arrow.attachedEntityId
              );
              if (origin) {
                nextFrame = applyEntityPositionToFrame(
                  nextFrame,
                  arrow.attachedEntityId,
                  origin[0],
                  origin[1]
                );
              }
            }
            return nextFrame;
          }
          return frame;
        });
      }),
    })),

  addFrame: () =>
    set((state) => {
      const frames = state.tactic.phases[state.activePhase];
      const current = frames[state.activeFrameIndex] ?? frames[frames.length - 1];
      if (!current) return state;
      let clonedFrame = JSON.parse(JSON.stringify(current)) as TacticFrame;

      // Auto-apply all bound arrows from Frame N into Frame N+1 positions
      for (const arrow of current.arrows) {
        if (arrow.attachedEntityId) {
          clonedFrame = applyEntityPositionToFrame(
            clonedFrame,
            arrow.attachedEntityId,
            arrow.to[0],
            arrow.to[1]
          );
        }
      }

      const nextStepId = frames.length + 1;
      clonedFrame.stepId = nextStepId;
      clonedFrame.title = `Frame ${nextStepId} — Progression`;
      clonedFrame.arrows = [];
      const insertAt = state.activeFrameIndex + 1;
      const nextFrames = [
        ...frames.slice(0, insertAt),
        clonedFrame,
        ...frames.slice(insertAt),
      ].map((f, idx) => ({ ...f, stepId: idx + 1 }));

      return {
        past: pushPast(state.past, state.tactic),
        future: [],
        activeFrameIndex: insertAt,
        isPlaying: false,
        tactic: {
          ...state.tactic,
          phases: {
            ...state.tactic.phases,
            [state.activePhase]: nextFrames,
          },
        },
      };
    }),

  deleteFrame: (index) =>
    set((state) => {
      const frames = state.tactic.phases[state.activePhase];
      if (frames.length <= 1) return state;
      const nextFrames = frames
        .filter((_, i) => i !== index)
        .map((f, i) => ({ ...f, stepId: i + 1 }));
      const nextIdx = Math.min(state.activeFrameIndex, nextFrames.length - 1);
      return {
        past: pushPast(state.past, state.tactic),
        future: [],
        activeFrameIndex: nextIdx,
        isPlaying: false,
        tactic: {
          ...state.tactic,
          phases: {
            ...state.tactic.phases,
            [state.activePhase]: nextFrames,
          },
        },
      };
    }),

  updateFrameMeta: (index, patch) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updateActiveFrame(state.tactic, state.activePhase, index, (frame) => ({
        ...frame,
        ...patch,
      })),
    })),

  updateOverlaysData: (data) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updateActiveFrame(
        state.tactic,
        state.activePhase,
        state.activeFrameIndex,
        (frame) => ({
          ...frame,
          overlaysData: {
            ...(frame.overlaysData ?? {}),
            ...data,
          },
        })
      ),
    })),

  addCustomZone: (zone) =>
    set((state) => {
      const shouldPushHistory = !state.dragSnapshot;
      const normalized: DangerZoneRect = {
        ...zone,
        id:
          zone.id ??
          `zone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: zone.label ?? 'TARGET ZONE',
        color: zone.color ?? 'cyan',
        isCustom: true,
      };
      return {
        past: shouldPushHistory ? pushPast(state.past, state.tactic) : state.past,
        future: shouldPushHistory ? [] : state.future,
        selectedZoneId: normalized.id ?? null,
        selectedPlayerId: null,
        overlays: {
          ...state.overlays,
          dangerZones: true,
        },
        tactic: updateActiveFrame(
          state.tactic,
          state.activePhase,
          state.activeFrameIndex,
          (frame) => ({
            ...frame,
            overlaysData: {
              ...(frame.overlaysData ?? {}),
              dangerZones: [
                ...(frame.overlaysData?.dangerZones ?? []),
                normalized,
              ],
            },
          })
        ),
      };
    }),

  updateCustomZone: (zoneId, patch) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      tactic: updateActiveFrame(
        state.tactic,
        state.activePhase,
        state.activeFrameIndex,
        (frame) => ({
          ...frame,
          overlaysData: {
            ...(frame.overlaysData ?? {}),
            dangerZones: (frame.overlaysData?.dangerZones ?? []).map((z) =>
              z.id === zoneId ? { ...z, ...patch } : z
            ),
          },
        })
      ),
    })),

  removeCustomZone: (zoneId) =>
    set((state) => ({
      past: pushPast(state.past, state.tactic),
      future: [],
      selectedZoneId:
        state.selectedZoneId === zoneId ? null : state.selectedZoneId,
      tactic: updateActiveFrame(
        state.tactic,
        state.activePhase,
        state.activeFrameIndex,
        (frame) => ({
          ...frame,
          overlaysData: {
            ...(frame.overlaysData ?? {}),
            dangerZones: (frame.overlaysData?.dangerZones ?? []).filter(
              (z) => z.id !== zoneId
            ),
          },
        })
      ),
    })),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const framesLen = previous.phases[state.activePhase].length;
      return {
        tactic: previous,
        past: nextPast,
        future: [cloneTactic(state.tactic), ...state.future].slice(0, 40),
        activeFrameIndex: Math.min(state.activeFrameIndex, Math.max(0, framesLen - 1)),
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      const framesLen = next.phases[state.activePhase].length;
      return {
        tactic: next,
        past: pushPast(state.past, state.tactic),
        future: nextFuture,
        activeFrameIndex: Math.min(state.activeFrameIndex, Math.max(0, framesLen - 1)),
      };
    }),
}));

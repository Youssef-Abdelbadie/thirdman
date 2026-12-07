export type TeamSide = 'home' | 'away';

export type CameraPreset = '2d' | 'broadcast' | 'behindGoal' | 'touchline';

export type OverlayType = 'offsideLine' | 'voronoi' | 'dangerZones';

export type TacticPhase = 'inPossession' | 'outOfPossession';

export type ArrowType = 'pass' | 'run' | 'press';

export interface PlayerNode {
  id: string;
  number: number;
  role: string; // e.g., "CB", "INV-FB", "F9"
  team: TeamSide;
  x: number; // 0 to 100 (left goal = 0, right goal = 100)
  y: number; // 0 to 100 (top touchline = 0, bottom touchline = 100)
}

export interface TacticalArrow {
  id: string;
  from: [number, number];
  to: [number, number];
  type: ArrowType;
  attachedEntityId?: string;
}

export type DangerZoneColor = 'amber' | 'cyan' | 'crimson';

export interface DangerZoneRect {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
  color?: DangerZoneColor;
  isCustom?: boolean;
}

export type TacticCategory = 'possession' | 'attacking' | 'defending' | 'set-pieces';

export interface TacticFrame {
  stepId: number;
  title: string;
  trigger?: string;
  description: string;
  ball: { x: number; y: number };
  players: PlayerNode[];
  arrows: TacticalArrow[];
  overlaysData?: {
    offsideLineX?: number;
    dangerZones?: DangerZoneRect[];
  };
}

export interface MatchReference {
  fixture: string; // e.g., "Real Madrid 0–4 FC Barcelona"
  competition: string; // e.g., "La Liga"
  date: string; // e.g., "Oct 2024"
  note: string; // 1 crisp sentence explaining how the tactic appeared in that match
}

export interface TacticDocument {
  slug: string;
  title: string;
  category: TacticCategory;
  howToCounter?: string;
  matchReference?: MatchReference;
  isCurated: boolean;
  manager?: {
    name: string;
    club: string;
    accentColor: string;
  };
  defaultCamera: CameraPreset;
  defaultOverlays: OverlayType[];
  phases: {
    inPossession: TacticFrame[];
    outOfPossession: TacticFrame[];
  };
  createdAt?: Date | string;
}

export interface CuratedTacticMeta {
  slug: string;
  subtitle: string;
  summary: string;
  formationLabel: string;
  highlights: string[];
  tactic: TacticDocument;
}

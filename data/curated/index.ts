import type {
  CuratedTacticMeta,
  TacticCategory,
  TacticDocument,
} from '@/types/tactics';
import { POSSESSION_TACTICS } from './possession';
import { ATTACKING_TACTICS } from './attacking';
import { DEFENDING_TACTICS } from './defending';
import { SET_PIECE_TACTICS } from './setPieces';

export interface TacticCategoryMeta {
  id: TacticCategory;
  label: string;
  shortLabel: string;
  overview: string;
  teaser: string;
  accentColor: string;
}

export const TACTIC_CATEGORIES: TacticCategoryMeta[] = [
  {
    id: 'possession',
    label: 'Possession & Build-up',
    shortLabel: 'Possession',
    overview:
      'Control the game from the back. Learn how elite teams bait pressure, create numerical overloads in midfield, and break man-to-man marking with structured rotations.',
    teaser: 'Positional play, 3-2-5 build-up, fluid rotations',
    accentColor: '#00E5FF',
  },
  {
    id: 'attacking',
    label: 'Attacking & Transitions',
    shortLabel: 'Attacking',
    overview:
      'Turn turnovers into high-percentage chances in seconds. Study vertical counter-attacks into open flanks and aggressive 5-second counter-pressing around the ball.',
    teaser: 'Vertical counters, 5-second counter-pressing',
    accentColor: '#38BDF8',
  },
  {
    id: 'defending',
    label: 'Defending & Pressing',
    shortLabel: 'Defending',
    overview:
      'Dictate where your opponent is allowed to play. Compare synchronized halfway offside traps, touchline pressing traps, and compact low blocks outside the box.',
    teaser: 'High line, offside traps, compact low blocks',
    accentColor: '#EF4444',
  },
  {
    id: 'set-pieces',
    label: 'Set Pieces',
    shortLabel: 'Set Pieces',
    overview:
      'Win tight matches from dead-ball situations. Break down near-post goalkeeper pinning, back-post blocking trains, and hybrid zonal corner defending.',
    teaser: 'Near-post routines, blocking trains, hybrid zonal defense',
    accentColor: '#F59E0B',
  },
];

export const CURATED_TACTICS: CuratedTacticMeta[] = [
  ...POSSESSION_TACTICS,
  ...ATTACKING_TACTICS,
  ...DEFENDING_TACTICS,
  ...SET_PIECE_TACTICS,
];

export function getCategoryMeta(
  category: string
): TacticCategoryMeta | undefined {
  return TACTIC_CATEGORIES.find((c) => c.id === category);
}

export function getCategoryLabel(category: TacticCategory): string {
  return getCategoryMeta(category)?.label ?? 'Tactical Concept';
}

export function getTacticsByCategory(
  category: TacticCategory
): CuratedTacticMeta[] {
  return CURATED_TACTICS.filter((item) => item.tactic.category === category);
}

export function getCuratedMetaBySlug(
  slug: string
): CuratedTacticMeta | undefined {
  return CURATED_TACTICS.find((item) => item.slug === slug);
}

export function getCuratedTacticBySlug(
  slug: string
): TacticDocument | undefined {
  return getCuratedMetaBySlug(slug)?.tactic;
}

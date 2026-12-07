import type { PlayerNode, TacticDocument } from '@/types/tactics';

export type FormationKey = '4-3-3' | '4-2-3-1' | '3-2-5' | '4-4-2';

interface TemplatePlayer {
  number: number;
  role: string;
  x: number;
  y: number;
}

const HOME_FORMATIONS: Record<FormationKey, TemplatePlayer[]> = {
  '4-3-3': [
    { number: 1, role: 'GK', x: 6, y: 50 },
    { number: 2, role: 'RB', x: 24, y: 15 },
    { number: 4, role: 'RCB', x: 21, y: 38 },
    { number: 5, role: 'LCB', x: 21, y: 62 },
    { number: 3, role: 'LB', x: 24, y: 85 },
    { number: 6, role: 'DM', x: 37, y: 50 },
    { number: 8, role: 'R8', x: 47, y: 32 },
    { number: 10, role: 'L8', x: 47, y: 68 },
    { number: 7, role: 'RW', x: 65, y: 17 },
    { number: 9, role: 'ST', x: 70, y: 50 },
    { number: 11, role: 'LW', x: 65, y: 83 },
  ],
  '4-2-3-1': [
    { number: 1, role: 'GK', x: 6, y: 50 },
    { number: 2, role: 'RB', x: 23, y: 15 },
    { number: 4, role: 'RCB', x: 20, y: 38 },
    { number: 5, role: 'LCB', x: 20, y: 62 },
    { number: 3, role: 'LB', x: 23, y: 85 },
    { number: 6, role: 'RDM', x: 36, y: 40 },
    { number: 8, role: 'LDM', x: 36, y: 60 },
    { number: 7, role: 'RAM', x: 54, y: 20 },
    { number: 10, role: 'CAM', x: 54, y: 50 },
    { number: 11, role: 'LAM', x: 54, y: 80 },
    { number: 9, role: 'ST', x: 71, y: 50 },
  ],
  '3-2-5': [
    { number: 1, role: 'GK', x: 8, y: 50 },
    { number: 2, role: 'RCB', x: 28, y: 25 },
    { number: 4, role: 'CCB', x: 26, y: 50 },
    { number: 5, role: 'LCB', x: 28, y: 75 },
    { number: 6, role: 'DM', x: 43, y: 39 },
    { number: 3, role: 'INV-FB', x: 43, y: 61 },
    { number: 7, role: 'RW', x: 68, y: 10 },
    { number: 8, role: 'R10', x: 62, y: 34 },
    { number: 9, role: 'ST', x: 73, y: 50 },
    { number: 10, role: 'L10', x: 62, y: 66 },
    { number: 11, role: 'LW', x: 68, y: 90 },
  ],
  '4-4-2': [
    { number: 1, role: 'GK', x: 6, y: 50 },
    { number: 2, role: 'RB', x: 22, y: 16 },
    { number: 4, role: 'RCB', x: 20, y: 38 },
    { number: 5, role: 'LCB', x: 20, y: 62 },
    { number: 3, role: 'LB', x: 22, y: 84 },
    { number: 7, role: 'RM', x: 42, y: 16 },
    { number: 6, role: 'RCM', x: 40, y: 40 },
    { number: 8, role: 'LCM', x: 40, y: 60 },
    { number: 11, role: 'LM', x: 42, y: 84 },
    { number: 9, role: 'ST', x: 64, y: 41 },
    { number: 10, role: 'ST', x: 64, y: 59 },
  ],
};

export function buildFormationPlayers(
  formation: FormationKey,
  team: 'home' | 'away'
): PlayerNode[] {
  const template = HOME_FORMATIONS[formation];
  return template.map((p, idx) => ({
    id: `${team === 'home' ? 'h' : 'a'}${idx + 1}`,
    number: p.number,
    role: p.role,
    team,
    x: team === 'home' ? p.x : 100 - p.x,
    y: team === 'home' ? p.y : 100 - p.y,
  }));
}

export function createStarterStudioTactic(): TacticDocument {
  const home = buildFormationPlayers('4-3-3', 'home');
  const away = buildFormationPlayers('4-4-2', 'away');
  const defaultPlayers = [...home, ...away];

  return {
    slug: 'custom-draft',
    title: 'Untitled Tactical Sequence',
    category: 'possession',
    howToCounter: '',
    isCurated: false,
    defaultCamera: '2d',
    defaultOverlays: [],
    phases: {
      inPossession: [
        {
          stepId: 1,
          title: 'Frame 1 — Opening Shape',
          description:
            'Drag players or the ball to build your opening structure, then click + Add Frame to animate the next movement.',
          ball: { x: 37, y: 50 },
          players: defaultPlayers,
          arrows: [{ id: 'init-1', from: [37, 50], to: [47, 32], type: 'pass' }],
          overlaysData: {
            offsideLineX: 80,
          },
        },
      ],
      outOfPossession: [
        {
          stepId: 1,
          title: 'Frame 1 — Defensive Block',
          description:
            'Configure your out-of-possession pressing triggers or compact defensive shape.',
          ball: { x: 64, y: 50 },
          players: [
            ...buildFormationPlayers('4-4-2', 'home'),
            ...buildFormationPlayers('4-3-3', 'away'),
          ],
          arrows: [{ id: 'init-oop-1', from: [60, 41], to: [64, 50], type: 'press' }],
          overlaysData: {
            offsideLineX: 22,
          },
        },
      ],
    },
  };
}

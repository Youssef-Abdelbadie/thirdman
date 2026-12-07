import type {
  PlayerNode,
  TacticalArrow,
  TacticPhase,
  TeamSide,
} from '@/types/tactics';

export type DangerZoneCategory =
  | 'turnover'
  | 'spaceInBehind'
  | 'exposedSpace'
  | 'targetSpace';

export interface AnalyzedDangerZone {
  id: string;
  label: string;
  category: DangerZoneCategory;
  x: number; // 0..100
  y: number; // 0..100
  w: number; // 0..100
  h: number; // 0..100
  threatScore: number;
  attackersCount: number;
  defendersCount: number;
}

export interface OffsideAnalysis {
  offsideLineX: number;
  defendingTeam: TeamSide;
  attackingTeam: TeamSide;
  secondLastDefenderX: number;
  deepestDefenderX: number;
  offsidePlayerIds: string[];
}

export function resolvePossessingTeam(
  players: PlayerNode[],
  ball: { x: number; y: number },
  phase?: TacticPhase
): TeamSide {
  if (phase === 'inPossession') return 'home';
  if (phase === 'outOfPossession') return 'away';

  let closestTeam: TeamSide = 'home';
  let minDist = Infinity;
  for (const player of players) {
    const d = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (d < minDist) {
      minDist = d;
      closestTeam = player.team;
    }
  }
  return closestTeam;
}

/**
 * Computes the FIFA-accurate offside line and identifies any attacking players
 * currently positioned in an offside position.
 */
export function computeOffsideState(
  players: PlayerNode[],
  ball: { x: number; y: number },
  possessingTeam: TeamSide,
  manualLineX?: number
): OffsideAnalysis {
  const attackingTeam: TeamSide = possessingTeam;
  const defendingTeam: TeamSide = possessingTeam === 'home' ? 'away' : 'home';

  const defenders = players.filter((p) => p.team === defendingTeam);
  const attackers = players.filter((p) => p.team === attackingTeam);

  if (defendingTeam === 'away') {
    const sorted = [...defenders].sort((a, b) => b.x - a.x);
    const deepestDefenderX = sorted[0]?.x ?? 95;
    const secondLastDefenderX = sorted[1]?.x ?? deepestDefenderX;
    const fifaLineX = Math.max(50, secondLastDefenderX, ball.x);
    const activeLineX =
      typeof manualLineX === 'number' ? manualLineX : fifaLineX;

    const offsidePlayerIds = attackers
      .filter((p) => p.x > 50 && p.x > activeLineX + 0.35)
      .map((p) => p.id);

    return {
      offsideLineX: Number(activeLineX.toFixed(2)),
      defendingTeam,
      attackingTeam,
      secondLastDefenderX,
      deepestDefenderX,
      offsidePlayerIds,
    };
  }

  const sorted = [...defenders].sort((a, b) => a.x - b.x);
  const deepestDefenderX = sorted[0]?.x ?? 5;
  const secondLastDefenderX = sorted[1]?.x ?? deepestDefenderX;
  const fifaLineX = Math.min(50, secondLastDefenderX, ball.x);
  const activeLineX = typeof manualLineX === 'number' ? manualLineX : fifaLineX;

  const offsidePlayerIds = attackers
    .filter((p) => p.x < 50 && p.x < activeLineX - 0.35)
    .map((p) => p.id);

  return {
    offsideLineX: Number(activeLineX.toFixed(2)),
    defendingTeam,
    attackingTeam,
    secondLastDefenderX,
    deepestDefenderX,
    offsidePlayerIds,
  };
}

function isInRect(
  px: number,
  py: number,
  rect: { x: number; y: number; w: number; h: number },
  margin = 1.5
): boolean {
  return (
    px >= rect.x - margin &&
    px <= rect.x + rect.w + margin &&
    py >= rect.y - margin &&
    py <= rect.y + rect.h + margin
  );
}

function isTargetOpen(
  pt: [number, number],
  defenders: PlayerNode[],
  radius = 10
): boolean {
  return defenders.every((d) => Math.hypot(d.x - pt[0], d.y - pt[1]) >= radius);
}

/**
 * Evaluates the real-time pitch state (players, ball, and tactical arrows)
 * and returns up to 3 simultaneous context-aware danger zones.
 */
export function computeDangerZones(
  players: PlayerNode[],
  ball: { x: number; y: number },
  arrows: TacticalArrow[],
  possessingTeam: TeamSide
): AnalyzedDangerZone[] {
  const defendingTeam: TeamSide = possessingTeam === 'home' ? 'away' : 'home';
  const attackers = players.filter((p) => p.team === possessingTeam);
  const defenders = players.filter((p) => p.team === defendingTeam);

  const zones: AnalyzedDangerZone[] = [];
  const offside = computeOffsideState(players, ball, possessingTeam);

  const actionArrows = arrows.filter(
    (a) => a.type === 'pass' || a.type === 'run'
  );
  const openActionArrows = actionArrows.filter((a) =>
    isTargetOpen(a.to, defenders, 10)
  );

  // 1. High-Press Turnover Trap (tight box around ball carrier + pressing defenders)
  const inOwnDefensiveThird =
    (possessingTeam === 'home' && ball.x < 33) ||
    (possessingTeam === 'away' && ball.x > 67);

  if (inOwnDefensiveThird) {
    const pressingDefenders = defenders.filter(
      (d) => Math.hypot(d.x - ball.x, d.y - ball.y) < 14
    );

    if (pressingDefenders.length >= 2) {
      const clusterXs = [ball.x, ...pressingDefenders.map((d) => d.x)];
      const clusterYs = [ball.y, ...pressingDefenders.map((d) => d.y)];

      const rawMinX = Math.min(...clusterXs) - 3;
      const rawMaxX = Math.max(...clusterXs) + 3;
      const rawMinY = Math.min(...clusterYs) - 3.5;
      const rawMaxY = Math.max(...clusterYs) + 3.5;

      const x = Math.max(2, rawMinX);
      const y = Math.max(4, rawMinY);
      const w = Math.max(8, Math.min(22, rawMaxX - x, 98 - x));
      const h = Math.max(10, Math.min(24, rawMaxY - y, 96 - y));

      zones.push({
        id: 'turnover-trap',
        label: pressingDefenders.length >= 3 ? 'PRESSURE TRAP' : 'TURNOVER RISK',
        category: 'turnover',
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        w: Number(w.toFixed(2)),
        h: Number(h.toFixed(2)),
        threatScore: 2.5 + pressingDefenders.length,
        attackersCount: attackers.filter(
          (a) => Math.hypot(a.x - ball.x, a.y - ball.y) < 14
        ).length,
        defendersCount: pressingDefenders.length,
      });
    }
  }

  // 2. Space In Behind (always evaluated independently of ball X)
  const AWAY_BOX_EDGE_X = 82.4;
  const HOME_BOX_EDGE_X = 17.6;

  const isDefendingAway = defendingTeam === 'away';
  const highLineGap = isDefendingAway
    ? AWAY_BOX_EDGE_X - offside.secondLastDefenderX
    : offside.secondLastDefenderX - HOME_BOX_EDGE_X;

  const runnersNearLine = attackers.filter(
    (a) => Math.abs(a.x - offside.offsideLineX) <= 8
  );

  const runArrowsBehind = arrows.filter(
    (a) =>
      a.type === 'run' &&
      (isDefendingAway
        ? a.to[0] > offside.offsideLineX
        : a.to[0] < offside.offsideLineX)
  );

  const openArrowsBehind = openActionArrows.filter((a) =>
    isDefendingAway
      ? a.to[0] > offside.offsideLineX
      : a.to[0] < offside.offsideLineX
  );

  if (
    highLineGap > 20 &&
    (runnersNearLine.length >= 1 || runArrowsBehind.length >= 1)
  ) {
    const xStart = isDefendingAway
      ? offside.offsideLineX
      : Math.max(
          4,
          Math.min(offside.offsideLineX - 8, offside.deepestDefenderX + 5)
        );
    const xEnd = isDefendingAway
      ? Math.min(
          96,
          Math.max(offside.offsideLineX + 8, offside.deepestDefenderX - 5)
        )
      : offside.offsideLineX;
    const w = Math.max(8, xEnd - xStart);

    const anchorYs = [
      ...runnersNearLine.map((r) => r.y),
      ...runArrowsBehind.map((a) => a.to[1]),
    ];
    const yMin = Math.max(14, Math.min(...anchorYs) - 14);
    const yMax = Math.min(86, Math.max(...anchorYs) + 14);

    zones.push({
      id: 'space-in-behind',
      label: 'SPACE IN BEHIND',
      category: 'spaceInBehind',
      x: Number(xStart.toFixed(2)),
      y: Number(yMin.toFixed(2)),
      w: Number(w.toFixed(2)),
      h: Number(Math.max(24, yMax - yMin).toFixed(2)),
      threatScore:
        2 +
        runnersNearLine.length +
        runArrowsBehind.length * 1.2 +
        openArrowsBehind.length * 1.4 +
        highLineGap / 20,
      attackersCount: runnersNearLine.length,
      defendersCount: 0,
    });
  }

  // 3. Exposed Half-Space / Zone 14 (middle/attacking third OR arrow-targeted)
  const inMiddleOrAttackingThird =
    (possessingTeam === 'home' && ball.x > 45) ||
    (possessingTeam === 'away' && ball.x < 55);

  const candidates = isDefendingAway
    ? [
        {
          id: 'left-half-space',
          label: 'EXPOSED HALF-SPACE',
          x: 68,
          y: 18,
          w: 14,
          h: 18,
        },
        {
          id: 'zone-14',
          label: 'ZONE 14 THREAT',
          x: 69,
          y: 38,
          w: 13,
          h: 24,
        },
        {
          id: 'right-half-space',
          label: 'EXPOSED HALF-SPACE',
          x: 68,
          y: 64,
          w: 14,
          h: 18,
        },
      ]
    : [
        {
          id: 'left-half-space',
          label: 'EXPOSED HALF-SPACE',
          x: 18,
          y: 18,
          w: 14,
          h: 18,
        },
        {
          id: 'zone-14',
          label: 'ZONE 14 THREAT',
          x: 18,
          y: 38,
          w: 13,
          h: 24,
        },
        {
          id: 'right-half-space',
          label: 'EXPOSED HALF-SPACE',
          x: 18,
          y: 64,
          w: 14,
          h: 18,
        },
      ];

  let bestExposed: AnalyzedDangerZone | null = null;

  if (inMiddleOrAttackingThird || openActionArrows.length > 0) {
    for (const c of candidates) {
      const atkCount = attackers.filter((a) => isInRect(a.x, a.y, c, 1.5)).length;
      const defCount = defenders.filter((d) => isInRect(d.x, d.y, c, 1.5)).length;
      const openArrowCount = openActionArrows.filter((a) =>
        isInRect(a.to[0], a.to[1], c, 2)
      ).length;

      const netUnmarked = atkCount - defCount;
      const arrowBoost = openArrowCount * 1.8;

      if ((atkCount > 0 && netUnmarked > 0) || openArrowCount > 0) {
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2;
        const distToBall = Math.hypot(ball.x - cx, ball.y - cy);
        const proximityBonus = inMiddleOrAttackingThird
          ? Math.max(0, 1 - distToBall / 45)
          : 0;
        const score = Math.max(0, netUnmarked) + arrowBoost + proximityBonus;

        if (score > 0 && (!bestExposed || score > bestExposed.threatScore)) {
          bestExposed = {
            id: c.id,
            label: c.label,
            category: 'exposedSpace',
            x: c.x,
            y: c.y,
            w: c.w,
            h: c.h,
            threatScore: Number(score.toFixed(2)),
            attackersCount: atkCount,
            defendersCount: defCount,
          };
        }
      }
    }
  }

  if (bestExposed) {
    zones.push(bestExposed);
  }

  // 4. Open Pass / Run Target Space outside existing zones
  for (const arrow of openActionArrows) {
    const inAttackingHalf = isDefendingAway
      ? arrow.to[0] > 50
      : arrow.to[0] < 50;
    if (!inAttackingHalf) continue;

    const alreadyCovered = zones.some((z) =>
      isInRect(arrow.to[0], arrow.to[1], z, 2)
    );
    if (alreadyCovered) continue;

    const w = 13;
    const h = 17;
    const x = Math.max(2, Math.min(98 - w, arrow.to[0] - w / 2));
    const y = Math.max(4, Math.min(96 - h, arrow.to[1] - h / 2));
    const isBehindLine = isDefendingAway
      ? arrow.to[0] > offside.offsideLineX
      : arrow.to[0] < offside.offsideLineX;

    zones.push({
      id: `target-${arrow.id}`,
      label: isBehindLine ? 'SPACE IN BEHIND' : 'TARGET SPACE',
      category: isBehindLine ? 'spaceInBehind' : 'targetSpace',
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      w,
      h,
      threatScore: isBehindLine ? 3.2 : 2.4,
      attackersCount: 1,
      defendersCount: 0,
    });
  }

  return zones
    .sort((a, b) => b.threatScore - a.threatScore)
    .slice(0, 3);
}

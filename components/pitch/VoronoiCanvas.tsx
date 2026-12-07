'use client';

import React, { useEffect, useRef } from 'react';
import { Delaunay } from 'd3-delaunay';
import type { PlayerNode } from '@/types/tactics';

interface VoronoiCanvasProps {
  players: PlayerNode[];
  visible: boolean;
  transitionDurationMs?: number;
  onSpaceControlChange?: (homePct: number, awayPct: number) => void;
}

function polygonArea(poly: number[][]): number {
  let area = 0;
  for (let i = 0; i < poly.length - 1; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) * 0.5;
}

export const VoronoiCanvas: React.FC<VoronoiCanvasProps> = ({
  players,
  visible,
  transitionDurationMs = 550,
  onSpaceControlChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const drawFrame = (positions: Array<{ id: string; team: 'home' | 'away'; x: number; y: number }>) => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const width = parent.clientWidth;
      const height = parent.clientHeight;
      if (width === 0 || height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      if (!visible || positions.length === 0) {
        ctx.restore();
        return;
      }

      const points: [number, number][] = positions.map((p) => [
        (p.x / 100) * width,
        (p.y / 100) * height,
      ]);

      const delaunay = Delaunay.from(points);
      const voronoi = delaunay.voronoi([0, 0, width, height]);

      let homeArea = 0;
      let awayArea = 0;

      for (let i = 0; i < positions.length; i++) {
        const cell = voronoi.cellPolygon(i);
        if (!cell) continue;

        const isHome = positions[i].team === 'home';
        const area = polygonArea(cell);
        if (isHome) homeArea += area;
        else awayArea += area;

        ctx.beginPath();
        ctx.moveTo(cell[0][0], cell[0][1]);
        for (let j = 1; j < cell.length; j++) {
          ctx.lineTo(cell[j][0], cell[j][1]);
        }
        ctx.closePath();

        ctx.fillStyle = isHome
          ? 'rgba(0, 229, 255, 0.13)'
          : 'rgba(245, 158, 11, 0.11)';
        ctx.fill();

        ctx.lineWidth = 1;
        ctx.strokeStyle = isHome
          ? 'rgba(0, 229, 255, 0.34)'
          : 'rgba(245, 158, 11, 0.28)';
        ctx.stroke();
      }

      const total = homeArea + awayArea;
      if (total > 0 && onSpaceControlChange) {
        const homePct = Math.round((homeArea / total) * 100);
        onSpaceControlChange(homePct, 100 - homePct);
      }

      ctx.restore();
    };

    if (!visible) {
      drawFrame([]);
      return;
    }

    // Initialize positions if first render
    const startPositions = new Map<string, { x: number; y: number }>();
    players.forEach((p) => {
      const prev = currentPositionsRef.current.get(p.id);
      startPositions.set(p.id, prev ? { ...prev } : { x: p.x, y: p.y });
    });

    if (transitionDurationMs <= 16) {
      players.forEach((p) => currentPositionsRef.current.set(p.id, { x: p.x, y: p.y }));
      drawFrame(players);
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / transitionDurationMs);
      // Cubic ease-out matching player transform curve
      const eased = 1 - Math.pow(1 - t, 3);

      const interpolated = players.map((p) => {
        const s = startPositions.get(p.id) ?? { x: p.x, y: p.y };
        const x = s.x + (p.x - s.x) * eased;
        const y = s.y + (p.y - s.y) * eased;
        currentPositionsRef.current.set(p.id, { x, y });
        return { id: p.id, team: p.team, x, y };
      });

      drawFrame(interpolated);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    const parent = canvas.parentElement;
    const observer = parent
      ? new ResizeObserver(() => {
          const latest = players.map((p) => {
            const cur = currentPositionsRef.current.get(p.id) ?? { x: p.x, y: p.y };
            return { id: p.id, team: p.team, x: cur.x, y: cur.y };
          });
          drawFrame(latest);
        })
      : null;

    if (parent && observer) observer.observe(parent);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      observer?.disconnect();
    };
  }, [players, visible, transitionDurationMs, onSpaceControlChange]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
};

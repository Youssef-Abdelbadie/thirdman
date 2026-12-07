'use client';

import React from 'react';
import type { PlayerNode } from '@/types/tactics';

interface MiniRadarPreviewProps {
  players: PlayerNode[];
  accentColor: string;
  hovered: boolean;
}

export const MiniRadarPreview: React.FC<MiniRadarPreviewProps> = ({
  players,
  accentColor,
  hovered,
}) => {
  return (
    <div className="relative aspect-[105/68] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0B291E]">
      {/* Subtle mowing stripe sheen */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.02) 10%, rgba(0,0,0,0.08) 10%, rgba(0,0,0,0.08) 20%)',
        }}
      />

      <svg
        viewBox="0 0 105 68"
        className="relative z-10 h-full w-full"
        preserveAspectRatio="none"
      >
        {/* Crisp mini pitch lines */}
        <g fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.45">
          <rect x="2" y="2" width="101" height="64" />
          <line x1="52.5" y1="2" x2="52.5" y2="66" />
          <circle cx="52.5" cy="34" r="8.5" />
          <rect x="2" y="15" width="15" height="38" />
          <rect x="88" y="15" width="15" height="38" />
        </g>

        {/* Formation connecting lines for Home team when hovered */}
        {hovered &&
          players
            .filter((p) => p.team === 'home')
            .slice(1, 6)
            .map((p, idx, arr) => {
              const next = arr[(idx + 1) % arr.length];
              return (
                <line
                  key={`link-${p.id}`}
                  x1={(p.x / 100) * 105}
                  y1={(p.y / 100) * 68}
                  x2={(next.x / 100) * 105}
                  y2={(next.y / 100) * 68}
                  stroke={accentColor}
                  strokeOpacity="0.28"
                  strokeWidth="0.45"
                  strokeDasharray="1.2 1.2"
                />
              );
            })}

        {/* Player radar dots */}
        {players.map((p) => {
          const cx = (p.x / 100) * 105;
          const cy = (p.y / 100) * 68;
          const isHome = p.team === 'home';
          return (
            <g key={p.id}>
              {hovered && isHome && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="3.2"
                  fill={accentColor}
                  fillOpacity="0.18"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHome ? (hovered ? '1.9' : '1.5') : '1.25'}
                fill={isHome ? accentColor : '#F59E0B'}
                fillOpacity={isHome ? 1 : hovered ? 0.72 : 0.45}
                className="transition-all duration-300"
              />
            </g>
          );
        })}
      </svg>

      {/* Hover label */}
      <div
        className={`pointer-events-none absolute right-2 bottom-2 rounded-md border border-white/10 bg-obsidian/80 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-200 backdrop-blur-sm transition-opacity duration-200 ${
          hovered ? 'opacity-100' : 'opacity-65'
        }`}
      >
        {hovered ? 'Base Formation Radar' : 'Hover for Radar'}
      </div>
    </div>
  );
};

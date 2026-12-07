'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Tv } from 'lucide-react';
import type { CuratedTacticMeta } from '@/types/tactics';
import { getCategoryLabel } from '@/data/curated';
import { MiniRadarPreview } from '@/components/hub/MiniRadarPreview';

interface ConceptCardProps {
  item: CuratedTacticMeta;
  index?: number;
}

export const ConceptCard: React.FC<ConceptCardProps> = ({ item, index = 0 }) => {
  const [hovered, setHovered] = useState(false);

  const primaryPhase =
    item.tactic.phases.outOfPossession.length >
    item.tactic.phases.inPossession.length
      ? 'outOfPossession'
      : 'inPossession';
  const primaryFrames = item.tactic.phases[primaryPhase];
  const baseFrame = primaryFrames[0];
  const accent = item.tactic.manager?.accentColor ?? '#00E5FF';
  const categoryLabel = getCategoryLabel(item.tactic.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link
        href={`/tactics/${item.slug}`}
        className="group flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-panel/90 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cyanAccent/40 hover:shadow-hud"
      >
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md border border-cyanAccent/30 bg-cyanAccent/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
              {categoryLabel}
            </span>
            <span className="rounded-md border border-white/10 bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-300">
              {primaryFrames.length} Keyframes
            </span>
          </div>

          <h3 className="text-lg font-bold leading-snug text-white transition-colors group-hover:text-cyanAccent sm:text-xl">
            {item.subtitle}
          </h3>

          <div className="mt-1.5 mb-3 flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accent }}
            />
            <span className="text-xs font-medium text-slate-200">
              {item.tactic.manager?.name}
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono text-[11px] text-slate-400">
              {item.tactic.manager?.club}
            </span>
          </div>

          <p className="mb-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {item.summary}
          </p>

          <MiniRadarPreview
            players={baseFrame.players}
            accentColor={accent}
            hovered={hovered}
          />
        </div>

        <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-3.5">
          {item.tactic.matchReference && (
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
              <Tv className="h-3 w-3 shrink-0 text-cyanAccent" />
              <span className="truncate">
                Inspired by:{' '}
                <span className="font-semibold text-slate-200">
                  {item.tactic.matchReference.fixture}
                </span>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-md border border-white/10 bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300">
                {item.formationLabel}
              </span>
              {item.highlights.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-white/[0.08] bg-obsidian/70 px-2 py-0.5 text-[10px] font-medium text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyanAccent">
              Analyze
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

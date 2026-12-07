'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Eye,
  Flag,
  Layers,
  Radio,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  CURATED_TACTICS,
  TACTIC_CATEGORIES,
  getCuratedMetaBySlug,
  getTacticsByCategory,
} from '@/data/curated';
import type { TacticCategory } from '@/types/tactics';
import { TacticalPitch } from '@/components/pitch/TacticalPitch';
import { Navbar } from '@/components/layout/Navbar';
import { ConceptCard } from '@/components/library/ConceptCard';

const CATEGORY_ICONS: Record<TacticCategory, React.ReactNode> = {
  possession: <Compass className="h-5 w-5 text-cyanAccent" />,
  attacking: <Zap className="h-5 w-5 text-sky-400" />,
  defending: <Shield className="h-5 w-5 text-crimsonAccent" />,
  'set-pieces': <Flag className="h-5 w-5 text-amberAccent" />,
};

const FEATURED_SLUGS = [
  'guardiola-positional-play',
  'flick-offside-trap',
  'arteta-blocking-train',
];

export const TacticalHubClient: React.FC = () => {
  const heroTactic = CURATED_TACTICS[0].tactic;
  const heroFrames = heroTactic.phases.inPossession;
  const [heroFrameIdx, setHeroFrameIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroFrameIdx((prev) => (prev + 1) % heroFrames.length);
    }, 2400);
    return () => clearInterval(timer);
  }, [heroFrames.length]);

  const featuredConcepts = FEATURED_SLUGS.map((slug) =>
    getCuratedMetaBySlug(slug)
  ).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar />

      {/* HERO SECTION WITH LIVE ANIMATED MINI-PITCH BACKGROUND */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-35 sm:opacity-45"
        >
          <div className="w-[125%] max-w-6xl translate-y-6 scale-105 blur-[0.4px]">
            <TacticalPitch
              frame={heroFrames[heroFrameIdx]}
              phase="inPossession"
              camera="broadcast"
              overlays={{ offsideLine: false, voronoi: true, dangerZones: false }}
              compact
            />
          </div>
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(11,15,25,0.28) 0%, rgba(11,15,25,0.88) 68%, #0B0F19 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyanAccent/35 bg-panel/80 px-3.5 py-1.5 backdrop-blur-md">
              <Radio className="h-3.5 w-3.5 text-cyanAccent animate-pulse" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-cyanAccent">
                TACTICAL LIBRARY &amp; PLAYBOOK
              </span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              <span className="block">Beyond the</span>
              <span className="block bg-gradient-to-r from-cyanAccent via-sky-300 to-amberAccent bg-clip-text text-transparent">
                90 minutes.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore how modern managers control space, trigger the press, and score
              from corners. Fork any breakdown into the Studio and test your own
              shape.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#pillars"
                className="inline-flex items-center gap-2 rounded-xl bg-cyanAccent px-5 py-3 text-sm font-bold text-obsidian shadow-cyanGlow transition hover:brightness-110"
              >
                <Compass className="h-4 w-4" />
                <span>Explore Library</span>
                <ArrowRight className="h-4 w-4" />
              </a>

              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-panel/80 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:border-cyanAccent/50 hover:bg-panel"
              >
                <Sparkles className="h-4 w-4 text-amberAccent" />
                <span>Open Tactical Studio</span>
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-panel/70 px-3 py-1.5 backdrop-blur-sm">
                <Layers className="h-3.5 w-3.5 text-cyanAccent" />
                4 Tactical Phase Libraries
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-panel/70 px-3 py-1.5 backdrop-blur-sm">
                <Eye className="h-3.5 w-3.5 text-amberAccent" />
                4 Perspective Camera Presets
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-panel/70 px-3 py-1.5 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-crimsonAccent" />
                Real-Time Voronoi &amp; Offside Overlays
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 1: TACTICAL PILLARS (4 CATEGORY PORTAL CARDS) */}
      <section
        id="pillars"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16"
      >
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyanAccent">
              Tactical Pillars
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Browse by Phase of Play
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Choose a tactical phase to study dedicated step-by-step concepts,
              triggers, and counter-strategies.
            </p>
          </div>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyanAccent hover:underline"
          >
            <span>Open Tactical Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {TACTIC_CATEGORIES.map((cat, idx) => {
            const count = getTacticsByCategory(cat.id).length;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <Link
                  href={`/library/${cat.id}`}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-panel/90 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cyanAccent/45 hover:shadow-hud"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-obsidian/80 transition group-hover:border-cyanAccent/40">
                        {CATEGORY_ICONS[cat.id]}
                      </span>
                      <span className="rounded-lg border border-white/10 bg-obsidian/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-300">
                        {count} Concepts
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white transition-colors group-hover:text-cyanAccent">
                      {cat.label}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {cat.teaser}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      Open Library
                    </span>
                    <ArrowRight className="h-4 w-4 text-cyanAccent transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: FEATURED BREAKDOWNS */}
      <section className="mx-auto max-w-7xl border-t border-white/[0.06] px-4 py-14 sm:px-6 sm:py-18">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-amberAccent">
              Hand-Picked Breakdowns
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Featured Tactical Studies
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Jump straight into three signature breakdowns or explore all 10 concepts
              inside the phase libraries above.
            </p>
          </div>
          <Link
            href="/library/possession"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyanAccent hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredConcepts.map((item, idx) => (
            <ConceptCard key={item.slug} item={item} index={idx} />
          ))}
        </div>
      </section>
    </div>
  );
};

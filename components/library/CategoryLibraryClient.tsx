'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search, X } from 'lucide-react';
import type { CuratedTacticMeta } from '@/types/tactics';
import type { TacticCategoryMeta } from '@/data/curated';
import { Navbar } from '@/components/layout/Navbar';
import { ConceptCard } from './ConceptCard';

interface CategoryLibraryClientProps {
  categoryMeta: TacticCategoryMeta;
  concepts: CuratedTacticMeta[];
}

export const CategoryLibraryClient: React.FC<CategoryLibraryClientProps> = ({
  categoryMeta,
  concepts,
}) => {
  const [selectedManager, setSelectedManager] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const managers = useMemo(() => {
    const names = new Set<string>();
    for (const c of concepts) {
      if (c.tactic.manager?.name) {
        names.add(c.tactic.manager.name);
      }
    }
    return ['All', ...Array.from(names)];
  }, [concepts]);

  const filteredConcepts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return concepts.filter((item) => {
      const matchesManager =
        selectedManager === 'All' ||
        item.tactic.manager?.name === selectedManager;
      if (!matchesManager) return false;
      if (!q) return true;
      return (
        item.subtitle.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.tactic.manager?.name.toLowerCase().includes(q) ?? false) ||
        (item.tactic.manager?.club.toLowerCase().includes(q) ?? false) ||
        item.formationLabel.toLowerCase().includes(q)
      );
    });
  }, [concepts, selectedManager, searchQuery]);

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Category Header */}
        <div className="mb-8 border-b border-white/[0.08] pb-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-1.5 font-mono text-xs text-slate-400"
          >
            <Link href="/" className="hover:text-cyanAccent transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="text-slate-400">Library</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="text-cyanAccent font-semibold">
              {categoryMeta.label}
            </span>
          </nav>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="mb-2 flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: categoryMeta.accentColor }}
                />
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyanAccent">
                  Tactical Phase
                </span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {categoryMeta.label}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {categoryMeta.overview}
              </p>
            </div>

            <span className="inline-flex items-center rounded-xl border border-cyanAccent/35 bg-cyanAccent/10 px-3.5 py-2 font-mono text-xs font-bold text-cyan-200">
              {concepts.length} Tactical Breakdown{concepts.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Quick Filter Bar */}
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-panel/75 p-3 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {managers.map((mgr) => {
              const active = selectedManager === mgr;
              return (
                <button
                  key={mgr}
                  type="button"
                  onClick={() => setSelectedManager(mgr)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-cyanAccent text-obsidian'
                      : 'border border-white/[0.06] bg-obsidian/60 text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {mgr}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search concepts or clubs..."
              aria-label="Search tactical concepts"
              className="w-full rounded-xl border border-white/10 bg-obsidian/80 py-1.5 pr-8 pl-8 text-xs text-white placeholder-slate-500 focus:border-cyanAccent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Concept Grid */}
        {filteredConcepts.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredConcepts.map((item, idx) => (
              <ConceptCard key={item.slug} item={item} index={idx} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-panel/60 p-10 text-center">
            <p className="text-sm font-medium text-slate-300">
              No tactical concepts match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedManager('All');
                setSearchQuery('');
              }}
              className="mt-3 rounded-lg border border-cyanAccent/40 bg-cyanAccent/10 px-3 py-1.5 text-xs font-semibold text-cyanAccent hover:bg-cyanAccent/20"
            >
              Reset Filters
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

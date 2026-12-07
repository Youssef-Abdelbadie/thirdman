'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Sparkles, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/library/possession', label: 'Possession' },
  { href: '/library/attacking', label: 'Attacking' },
  { href: '/library/defending', label: 'Defending' },
  { href: '/library/set-pieces', label: 'Set Pieces' },
];

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isLinkActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-obsidian/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Logo */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <BrandLogo className="h-8 w-8 shadow-cyanGlow transition group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-white">
              Third<span className="text-cyanAccent">Man</span>
            </span>
            <span className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.2em] text-slate-400">
              Tactical Playbook
            </span>
          </div>
        </Link>

        {/* Center: Primary Category Routes */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-cyanAccent/15 text-cyanAccent border border-cyanAccent/35'
                    : 'border border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Tactical Studio CTA + Mobile Hamburger */}
        <div className="flex items-center gap-2">
          <Link
            href="/studio"
            className={`inline-flex items-center gap-1.5 rounded-xl bg-cyanAccent px-3.5 py-1.5 text-xs font-bold text-obsidian shadow-cyanGlow transition hover:brightness-110 ${
              pathname?.startsWith('/studio')
                ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-obsidian'
                : ''
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Tactical Studio</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-panel/80 text-slate-200 transition hover:border-white/25 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/[0.08] bg-panel/95 backdrop-blur-md md:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3"
            >
              {NAV_LINKS.map((link) => {
                const active = isLinkActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${
                      active
                        ? 'border border-cyanAccent/35 bg-cyanAccent/15 text-cyanAccent'
                        : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <Link
                href="/studio"
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-cyanAccent px-4 py-2.5 text-sm font-bold text-obsidian shadow-cyanGlow"
              >
                <Sparkles className="h-4 w-4" />
                <span>Open Tactical Studio</span>
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

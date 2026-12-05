import { Shuffle } from 'lucide-react';
import type { ActiveSection } from '../types';

interface HeaderProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onRandomGame: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string }[] = [
  { id: 'games', label: 'Games' },
  { id: 'popular', label: 'Popular' },
  { id: 'browser', label: 'Google Browser' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'about', label: 'About' },
];

export function Header({ activeSection, onNavigate, onRandomGame }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B090A]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Spicy Chili Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('games')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] rounded-lg"
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <linearGradient id="oj-chili-bg" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FF6B00" />
                <stop offset="1" stopColor="#DC2626" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#oj-chili-bg)" />
            {/* Stylized chili pepper silhouette */}
            <path
              d="M21 9.5C21 9.5 22.5 7 24 6.5M20.5 10.5C22.2 12 22.8 15.2 21 18.6C19.1 22.1 14.8 24.4 10.2 24.2C9.2 24.1 8.8 23.1 9.5 22.4C11.9 20.1 14.3 18.2 15.6 15.6C16.7 13.4 17 11.4 18.6 10.3C19.3 9.8 20 10 20.5 10.5Z"
              stroke="#0B090A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="#FFE4D6"
            />
          </svg>
          <span className="font-display text-2xl font-extrabold tracking-tight text-white">
            O.J <span className="text-[#FF5500]">Games</span>
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] rounded ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-gradient-to-r from-[#FF5500] to-[#DC2626] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRandomGame}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B090A]"
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
            <span>Random Game</span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between gap-2 border-t border-white/5 px-4 py-2 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
                isActive
                  ? 'bg-[#FF5500]/15 text-[#FF6B1A]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

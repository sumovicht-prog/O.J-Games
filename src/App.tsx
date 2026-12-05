import { useEffect, useMemo, useState } from 'react';
import { Car, Crosshair, EyeOff, Flame, Globe, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { GameCard } from './components/GameCard';
import { GameStage } from './components/GameStage';
import { Header } from './components/Header';
import { UnblockedBrowser } from './components/UnblockedBrowser';
import type { ActiveSection, CloakPresetId, GameCategory, GameEntry } from './types';

const CATEGORIES: GameCategory[] = [
  'All',
  'Shooter',
  'Racing',
  'Action',
  'Arcade',
  'Sports',
  'Multiplayer',
  'Puzzle',
];

const FAVORITES_STORAGE_KEY = 'oj-games-favorites';
const CLOAK_PRESET_KEY = 'oj-games-cloak-preset';

const CLOAK_PRESETS: Record<
  CloakPresetId,
  { tabTitle: string; heading: string; paragraphs: string[] }
> = {
  docs: {
    tabTitle: 'Unit 4 Study Notes — Google Docs',
    heading: 'Unit 4: Cellular Respiration & Energy Transfer',
    paragraphs: [
      'Cellular respiration is the metabolic pathway through which cells convert biochemical energy from nutrients into adenosine triphosphate (ATP), releasing waste products in the process.',
      'Glycolysis occurs in the cytoplasm and breaks down one six-carbon glucose molecule into two three-carbon pyruvate molecules, yielding a net gain of 2 ATP and 2 NADH.',
      'In aerobic organisms, pyruvate enters the mitochondrial matrix for the citric acid cycle, followed by oxidative phosphorylation along the inner mitochondrial membrane.',
    ],
  },
  classroom: {
    tabTitle: 'Classes — Google Classroom',
    heading: 'World History · Week 12 Reading Assignment',
    paragraphs: [
      'Review chapters 9 through 11 on maritime trade networks and early technological exchange across the Indian Ocean basin.',
      'Be prepared to summarize three primary source documents in your Thursday discussion seminar.',
    ],
  },
  wikipedia: {
    tabTitle: 'Thermodynamics - Wikipedia',
    heading: 'Laws of Thermodynamics',
    paragraphs: [
      'Thermodynamics is a branch of physics that deals with heat, work, and temperature, and their relation to energy, entropy, and the physical properties of matter and radiation.',
      'The four laws of thermodynamics define fundamental physical quantities that characterize thermodynamic systems at thermal equilibrium.',
    ],
  },
  khan: {
    tabTitle: 'Algebra II | Khan Academy',
    heading: 'Polynomial Factorization & Rational Expressions',
    paragraphs: [
      'When factoring higher-degree polynomials, look first for a greatest common factor across all terms before applying difference of squares or grouping.',
      'Check excluded values for any denominator before simplifying rational expressions.',
    ],
  },
};

export default function App() {
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('games');
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGame, setActiveGame] = useState<GameEntry | null>(null);
  const [cloaked, setCloaked] = useState(false);

  const [cloakPreset, setCloakPreset] = useState<CloakPresetId>(() => {
    try {
      const saved = localStorage.getItem(CLOAK_PRESET_KEY) as CloakPresetId | null;
      return saved && saved in CLOAK_PRESETS ? saved : 'docs';
    } catch {
      return 'docs';
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    fetch('/games.json')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load games catalog.');
        return res.json() as Promise<GameEntry[]>;
      })
      .then((data) => {
        if (!cancelled) {
          setGames(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load games.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(CLOAK_PRESET_KEY, cloakPreset);
    } catch {
      // ignore storage errors
    }
  }, [cloakPreset]);

  useEffect(() => {
    const originalTitle = 'O.J Games — Sp1cy Unblocked Arcade & Google Browser';
    document.title = cloaked ? CLOAK_PRESETS[cloakPreset].tabTitle : originalTitle;
  }, [cloaked, cloakPreset]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && e.shiftKey) {
        setCloaked((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handlePlayGame = (game: GameEntry) => {
    setActiveGame(game);
    if (activeSection === 'browser' || activeSection === 'about') {
      setActiveSection('games');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRandomGame = () => {
    if (!games.length) return;
    const pool = games.filter((g) => g.id !== activeGame?.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? games[0];
    handlePlayGame(chosen);
  };

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    if (section === 'browser' || section === 'about') {
      setActiveGame(null);
    }
  };

  const handleJumpCategory = (category: GameCategory) => {
    setActiveGame(null);
    setActiveSection('games');
    setSelectedCategory(category);
  };

  const handleWipeLocalData = () => {
    setFavorites([]);
    setSearchQuery('');
    try {
      localStorage.removeItem(FAVORITES_STORAGE_KEY);
      localStorage.removeItem(CLOAK_PRESET_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((game) => {
      if (activeSection === 'popular' && !game.popular) return false;
      if (activeSection === 'favorites' && !favorites.includes(game.id)) return false;
      if (selectedCategory !== 'All' && game.category !== selectedCategory) return false;
      if (
        q &&
        !game.title.toLowerCase().includes(q) &&
        !game.category.toLowerCase().includes(q) &&
        !game.heat.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [games, activeSection, selectedCategory, searchQuery, favorites]);

  const featuredGames = useMemo(() => games.filter((g) => g.popular).slice(0, 4), [games]);
  const shooterCount = useMemo(() => games.filter((g) => g.category === 'Shooter').length, [games]);
  const racingCount = useMemo(() => games.filter((g) => g.category === 'Racing').length, [games]);

  if (cloaked) {
    const preset = CLOAK_PRESETS[cloakPreset];
    return (
      <div className="min-h-screen bg-white text-slate-900 p-8 sm:p-12">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h1 className="text-xl font-semibold">{preset.heading}</h1>
            <button
              type="button"
              onClick={() => setCloaked(false)}
              className="rounded border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Return
            </button>
          </div>
          <div className="mt-6 space-y-4 text-sm leading-7 text-slate-700">
            {preset.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B090A] text-zinc-100 flex flex-col">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onRandomGame={handleRandomGame}
      />

      <main className="flex-1">
        {activeGame && (
          <GameStage
            game={activeGame}
            isFavorite={favorites.includes(activeGame.id)}
            onClose={() => setActiveGame(null)}
            onToggleFavorite={toggleFavorite}
            onCloak={() => setCloaked(true)}
          />
        )}

        {activeSection === 'browser' ? (
          <UnblockedBrowser />
        ) : activeSection === 'about' ? (
          <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
            <p className="text-xs font-semibold tracking-wide text-[#FF6B1A]">
              Inspired by Sp1cy Games By O.J
            </p>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white">
              About <span className="text-[#FF5500]">O.J Games</span>
            </h1>
            <p className="mt-4 text-base leading-7 text-zinc-300">
              Built in the spirit of Sp1cy Games By O.J, O.J Games brings together a fiery arcade of unblocked shooter, racing, action, and classic web games alongside a private Google-powered unblocked browser.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#161113] p-6">
                <h2 className="font-display text-xl font-bold text-white">Flamin&apos; Hot Arcade</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Browse <span className="font-mono tabular-nums text-zinc-200">{games.length}</span> embedded HTML5 games including{' '}
                  <span className="font-mono tabular-nums text-zinc-200">{shooterCount}</span> shooters and{' '}
                  <span className="font-mono tabular-nums text-zinc-200">{racingCount}</span> racing titles stored in an iframe catalog.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#161113] p-6">
                <h2 className="font-display text-xl font-bold text-white">Privacy & Screen Cloak</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  Embedded games and proxied sites run with strict no-referrer headers and cookie stripping. Press{' '}
                  <span className="font-mono text-zinc-200">Shift + Esc</span> anytime to switch the tab into study notes.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label htmlFor="cloak-preset-select" className="text-xs text-zinc-400">
                    Disguise as:
                  </label>
                  <select
                    id="cloak-preset-select"
                    value={cloakPreset}
                    onChange={(e) => setCloakPreset(e.target.value as CloakPresetId)}
                    className="rounded-lg border border-white/10 bg-[#0B090A] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-[#FF5500] focus:outline-none"
                  >
                    <option value="docs">Google Docs</option>
                    <option value="classroom">Google Classroom</option>
                    <option value="wikipedia">Wikipedia</option>
                    <option value="khan">Khan Academy</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleWipeLocalData}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-[#DC2626]/50 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#FF6B1A]" aria-hidden="true" />
                    <span>Clear Saved Data</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Spicy Chili / Flamin' Hot Hero Banner */}
            {!activeGame && activeSection === 'games' && (
              <section className="relative overflow-hidden border-b border-white/8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-[#FF4500]/18 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-[#E11D48]/15 blur-3xl"
                />

                <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-12">
                  <div className="lg:col-span-7">
                    <div className="flex items-center gap-2.5 text-xs font-semibold tracking-wide text-[#FF6B1A]">
                      <span>Sp1cy Games By O.J Edition</span>
                      <span aria-hidden="true" className="text-zinc-600">·</span>
                      <span className="inline-flex items-center gap-1 text-zinc-300">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#FF5500]" aria-hidden="true" />
                        <span>No-Referrer Privacy Active</span>
                      </span>
                    </div>

                    <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight text-white sm:text-6xl">
                      Flamin&apos; Hot Heat.{' '}
                      <span className="bg-gradient-to-r from-[#FF7A00] via-[#FF4500] to-[#E11D48] bg-clip-text text-transparent">
                        Unblocked Play.
                      </span>
                    </h1>

                    <p className="mt-3 max-w-xl text-base leading-relaxed text-zinc-300">
                      Turn up the heat with{' '}
                      <span className="font-mono tabular-nums text-white">{shooterCount}</span> shooters,{' '}
                      <span className="font-mono tabular-nums text-white">{racingCount}</span> racing games, and a built-in{' '}
                      <span className="text-white font-medium">Google Unblocked Browser</span>.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleJumpCategory('Shooter')}
                        className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
                      >
                        <Crosshair className="h-4 w-4" aria-hidden="true" />
                        <span>Play Shooters</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJumpCategory('Racing')}
                        className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#FF5500]/45 bg-[#1D1214] px-5 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:border-[#FF5500] hover:text-white"
                      >
                        <Car className="h-4 w-4 text-[#FF6B1A]" aria-hidden="true" />
                        <span>Play Racing</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleNavigate('browser')}
                        className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-[#161113] px-4 py-2.5 text-sm font-semibold text-zinc-100 transition-colors hover:border-[#FF5500]/60 hover:text-white"
                      >
                        <Globe className="h-4 w-4 text-[#FF6B1A]" aria-hidden="true" />
                        <span>Google Browser</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCloaked(true)}
                        title="Shift + Esc"
                        className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-transparent px-4 py-2.5 text-sm font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100"
                      >
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        <span>Hide Screen</span>
                      </button>
                    </div>
                  </div>

                  {/* Flamin' Hot Chili & Crunch Emblem + Featured 2x2 */}
                  <div className="lg:col-span-5">
                    <div className="mb-3 flex items-center justify-between rounded-xl border border-[#FF5500]/25 bg-gradient-to-r from-[#231012] via-[#1B1012] to-[#161113] px-4 py-3">
                      <div className="flex items-center gap-3">
                        {/* Custom Chili Pepper & Flamin' Hot Crunch SVG */}
                        <svg width="46" height="40" viewBox="0 0 46 40" fill="none" aria-hidden="true" className="shrink-0">
                          <defs>
                            <linearGradient id="chili-grad" x1="4" y1="6" x2="26" y2="34" gradientUnits="userSpaceOnUse">
                              <stop stopColor="#FF6B00" />
                              <stop offset="0.55" stopColor="#EF4444" />
                              <stop offset="1" stopColor="#B91C1C" />
                            </linearGradient>
                            <linearGradient id="crunch-grad" x1="22" y1="10" x2="42" y2="34" gradientUnits="userSpaceOnUse">
                              <stop stopColor="#FF8C00" />
                              <stop offset="1" stopColor="#DC2626" />
                            </linearGradient>
                          </defs>
                          {/* Chili pepper */}
                          <path
                            d="M17 7C17.8 4.8 19.6 3.4 21.5 3"
                            stroke="#4ADE80"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M17.5 8.5C20.2 9.8 21.2 14.5 19.4 19.5C17.5 24.8 12.2 29.8 6.4 31.2C5.2 31.5 4.6 30.2 5.4 29.2C8.4 25.4 10.6 22.1 11.7 18.2C12.8 14.3 13.5 9.8 16.1 8.6C16.6 8.3 17.1 8.3 17.5 8.5Z"
                            fill="url(#chili-grad)"
                          />
                          {/* Flamin' Hot crunch puff */}
                          <path
                            d="M27 14C28.5 11.5 32 11.2 33.8 13.5C35.2 15.2 34.4 18 36.2 19.8C38.4 22 41.2 22.5 40.6 25.8C40 29 36.5 30.2 33.4 29.6C30.4 29 27.6 31.2 25.2 29.2C22.8 27.2 24.4 24 25.2 21.2C26 18.5 25.5 16.5 27 14Z"
                            fill="url(#crunch-grad)"
                          />
                          <circle cx="31" cy="19" r="1.4" fill="#FFD166" />
                          <circle cx="35" cy="25" r="1.2" fill="#FFD166" />
                          <circle cx="28" cy="25.5" r="1.1" fill="#FFE8D6" />
                        </svg>
                        <div>
                          <p className="font-display text-lg font-bold tracking-tight text-white">
                            Sp1cy Heat Picks
                          </p>
                          <p className="text-xs text-zinc-400">
                            Flamin&apos; Hot Shooters &amp; High-Speed Racers
                          </p>
                        </div>
                      </div>
                      <Flame className="h-5 w-5 text-[#FF5500] shrink-0" aria-hidden="true" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {featuredGames.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handlePlayGame(item)}
                          className="group relative aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-[#161113] text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#FF5500]/60"
                        >
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-3">
                            <p className="truncate text-sm font-semibold text-white">{item.title}</p>
                            <p className="text-xs text-[#FF8A4C]">{item.category}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Arcade Workspace Controls & Grid */}
            <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                    {activeSection === 'popular'
                      ? "Flamin' Hot Popular Games"
                      : activeSection === 'favorites'
                        ? 'Your Saved Games'
                        : selectedCategory === 'All'
                          ? 'All Unblocked Games'
                          : `${selectedCategory} Games`}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400 font-mono tabular-nums">
                    {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'} ready
                  </p>
                </div>

                {/* Search + Quick Cloak */}
                <div className="flex items-center gap-2.5">
                  <div className="relative w-full md:w-72">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search shooters, racers, games..."
                      aria-label="Search games"
                      className="h-10 w-full rounded-lg border border-white/10 bg-[#161113] pl-9 pr-9 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#FF5500] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Category Filter Bar */}
              <div
                role="tablist"
                aria-label="Filter games by category"
                className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1"
              >
                {CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] ${
                        isActive
                          ? 'bg-gradient-to-r from-[#FF5500] to-[#DC2626] text-white'
                          : 'border border-white/8 bg-[#161113] text-zinc-400 hover:border-white/20 hover:text-zinc-100'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {/* States: Loading / Error / Empty / Grid */}
              {loading ? (
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-[4/3] animate-pulse rounded-xl border border-white/8 bg-[#161113]"
                    />
                  ))}
                </div>
              ) : error ? (
                <div className="mt-8 rounded-xl border border-[#DC2626]/40 bg-[#161113] p-8 text-center">
                  <p className="text-sm font-medium text-[#FCA5A5]">{error}</p>
                </div>
              ) : filteredGames.length === 0 ? (
                <div className="mt-8 rounded-xl border border-white/8 bg-[#161113] p-10 text-center">
                  <p className="text-base font-semibold text-zinc-200">
                    {activeSection === 'favorites'
                      ? 'No favorite games saved yet.'
                      : 'No games matched your filter.'}
                  </p>
                  <p className="mt-1 text-sm text-zinc-400">
                    {activeSection === 'favorites'
                      ? 'Click the heart icon on any game card to pin it here.'
                      : 'Try clearing your search or choosing another category.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      if (activeSection === 'favorites') setActiveSection('games');
                    }}
                    className="mt-4 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Browse All Games
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredGames.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      isFavorite={favorites.includes(game.id)}
                      onPlay={handlePlayGame}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-white/8 bg-[#0B090A] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <span>O.J Games · Inspired by Sp1cy Games By O.J</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('games')}
              className="hover:text-zinc-300"
            >
              Games
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('browser')}
              className="hover:text-zinc-300"
            >
              Google Browser
            </button>
            <button
              type="button"
              onClick={() => setCloaked(true)}
              className="hover:text-zinc-300"
            >
              Hide Screen (Shift+Esc)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

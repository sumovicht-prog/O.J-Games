import { useRef, useState } from 'react';
import { ArrowLeft, EyeOff, Heart, Maximize2, Minimize2, RotateCw } from 'lucide-react';
import type { GameEntry } from '../types';
import { extractIframeSrc } from '../utils/iframeParser';

interface GameStageProps {
  game: GameEntry;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onCloak: () => void;
}

export function GameStage({ game, isFavorite, onClose, onToggleFavorite, onCloak }: GameStageProps) {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [reloadCounter, setReloadCounter] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  const iframeSrc = extractIframeSrc(game.iframe, game.url);

  const handleFullscreen = async () => {
    const el = stageContainerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      setTheaterMode((prev) => !prev);
    }
  };

  return (
    <section
      aria-label={`Playing ${game.title}`}
      className={`${
        theaterMode
          ? 'fixed inset-0 z-50 flex flex-col bg-[#0B090A] p-3 sm:p-4'
          : 'mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8'
      }`}
    >
      <div
        ref={stageContainerRef}
        className={`flex flex-col overflow-hidden rounded-xl border border-[#FF5500]/40 bg-[#161113] ${
          theaterMode ? 'h-full' : ''
        }`}
      >
        {/* Stage Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1D1518] px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#FF5500]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Arcade</span>
            </button>
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold tracking-tight text-white">
                {game.title}
              </h2>
              <p className="truncate text-xs text-zinc-400">
                <span>{game.category}</span>
                <span aria-hidden="true" className="mx-1.5 text-zinc-600">·</span>
                <span className="text-[#FF6B1A]">{game.heat}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCloak}
              title="Quick hide screen (Shift + Esc)"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-[#FF5500]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hide</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(game.id)}
              aria-pressed={isFavorite}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] ${
                isFavorite
                  ? 'border-[#DC2626]/50 bg-[#DC2626]/15 text-[#FCA5A5]'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current text-[#EF4444]' : ''}`} aria-hidden="true" />
              <span>{isFavorite ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => setReloadCounter((c) => c + 1)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reload</span>
            </button>

            <button
              type="button"
              onClick={() => setTheaterMode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
            >
              {theaterMode ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{theaterMode ? 'Exit Theater' : 'Theater'}</span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-3.5 py-1.5 text-xs font-semibold text-white transition-transform hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Embedded Game Iframe with no-referrer privacy */}
        <div className={`relative w-full bg-black ${theaterMode ? 'flex-1' : 'aspect-[16/9] min-h-[480px] max-h-[76vh]'}`}>
          <iframe
            key={`${game.id}-${reloadCounter}`}
            src={iframeSrc}
            title={game.title}
            referrerPolicy="no-referrer"
            allowFullScreen
            allow="fullscreen; autoplay; gamepad; pointer-lock"
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </section>
  );
}

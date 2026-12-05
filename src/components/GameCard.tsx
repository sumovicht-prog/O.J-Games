import { useState } from 'react';
import { Flame, Heart, Play } from 'lucide-react';
import type { GameEntry } from '../types';

interface GameCardProps {
  game: GameEntry;
  isFavorite: boolean;
  onPlay: (game: GameEntry) => void;
  onToggleFavorite: (id: string) => void;
}

export function GameCard({ game, isFavorite, onPlay, onToggleFavorite }: GameCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isFlamin = game.heat === "Flamin' Hot";

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#161113] transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#FF5500]/55">
      <button
        type="button"
        onClick={() => onPlay(game)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#1E1619] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF5500]"
      >
        {!imgFailed ? (
          <img
            src={game.thumbnail}
            alt={game.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#2B110D] via-[#1C1115] to-[#120D0F] p-4 text-center">
            <Flame className="h-8 w-8 text-[#FF5500]" aria-hidden="true" />
            <span className="font-display text-lg font-bold text-zinc-200 line-clamp-1">
              {game.title}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-60 transition-opacity duration-150 group-hover:opacity-90" />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Play</span>
          </span>
        </div>
      </button>

      <div className="flex items-center justify-between gap-3 px-3.5 py-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="block w-full truncate text-left text-sm font-semibold text-zinc-100 transition-colors hover:text-[#FF6B1A] focus-visible:outline-none focus-visible:underline"
          >
            {game.title}
          </button>
          <p className="mt-0.5 truncate text-xs text-zinc-400">
            <span>{game.category}</span>
            <span aria-hidden="true" className="mx-1.5 text-zinc-600">·</span>
            <span className={isFlamin ? 'text-[#FF6B1A] font-medium' : 'text-zinc-400'}>
              {game.heat}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(game.id)}
          aria-label={isFavorite ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
          aria-pressed={isFavorite}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] ${
            isFavorite
              ? 'border-[#DC2626]/50 bg-[#DC2626]/15 text-[#EF4444]'
              : 'border-white/8 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

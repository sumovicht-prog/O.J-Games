import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  Lock,
  RotateCw,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { isSafeHttpUrl } from '../utils/iframeParser';

interface BookmarkItem {
  label: string;
  url: string;
  mode: 'proxy' | 'direct';
}

const BOOKMARKS: BookmarkItem[] = [
  { label: 'Google Search', url: 'https://www.google.com/search?igu=1&q=unblocked+games', mode: 'direct' },
  { label: 'Google News', url: 'https://www.google.com/search?igu=1&q=world+news', mode: 'direct' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page', mode: 'proxy' },
  { label: 'Internet Archive', url: 'https://archive.org/', mode: 'proxy' },
  { label: '3kh0 Arcade', url: 'https://3kh0.github.io/projects.html', mode: 'direct' },
  { label: 'UBG98 Arcade', url: 'https://ubg98.github.io/', mode: 'direct' },
];

interface ResolvedNav {
  url: string;
  mode?: 'proxy' | 'direct';
}

function normalizeInputToGoogleOrUrl(raw: string): ResolvedNav {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: 'https://www.google.com/search?igu=1&q=unblocked', mode: 'direct' };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const isGoogleEmbed = /^https:\/\/www\.google\.com\/search\?igu=1/i.test(trimmed);
    return { url: trimmed, mode: isGoogleEmbed ? 'direct' : undefined };
  }

  if (!trimmed.includes(' ') && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return { url: `https://${trimmed}`, mode: 'proxy' };
  }

  return {
    url: `https://www.google.com/search?igu=1&q=${encodeURIComponent(trimmed)}`,
    mode: 'direct',
  };
}

export function UnblockedBrowser() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [history, setHistory] = useState<{ url: string; mode: 'proxy' | 'direct' }[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [addressInput, setAddressInput] = useState('');
  const [homeQuery, setHomeQuery] = useState('');
  const [browseMode, setBrowseMode] = useState<'proxy' | 'direct'>('direct');
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const currentEntry = historyIndex >= 0 ? history[historyIndex] : null;
  const currentUrl = currentEntry?.url ?? '';

  const navigateTo = useCallback(
    (target: string, modeOverride?: 'proxy' | 'direct') => {
      const resolved = normalizeInputToGoogleOrUrl(target);
      if (!isSafeHttpUrl(resolved.url)) return;

      const effectiveMode = modeOverride ?? resolved.mode ?? browseMode;
      setBrowseMode(effectiveMode);

      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, { url: resolved.url, mode: effectiveMode }];
      });
      setHistoryIndex((prev) => prev + 1);
      setAddressInput(resolved.url);
      setIsLoading(true);
    },
    [browseMode, historyIndex],
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) {
        return;
      }
      if (!event.data || typeof event.data !== 'object') return;
      const payload = event.data as { type?: string; url?: string };
      if (payload.type === 'oj-browser-navigate' && typeof payload.url === 'string') {
        if (isSafeHttpUrl(payload.url)) {
          navigateTo(payload.url, 'proxy');
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [navigateTo]);

  const handleToolbarSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigateTo(addressInput);
  };

  const handleGoogleHomeSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigateTo(homeQuery || 'unblocked games', 'direct');
  };

  const handleBack = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setAddressInput(history[nextIdx].url);
    setBrowseMode(history[nextIdx].mode);
    setIsLoading(true);
  };

  const handleForward = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setAddressInput(history[nextIdx].url);
    setBrowseMode(history[nextIdx].mode);
    setIsLoading(true);
  };

  const handleHome = () => {
    setHistory([]);
    setHistoryIndex(-1);
    setAddressInput('');
    setHomeQuery('');
    setIsLoading(false);
  };

  const handleClearHistory = () => {
    setHistory([]);
    setHistoryIndex(-1);
    setAddressInput('');
    setHomeQuery('');
    setIsLoading(false);
  };

  const frameSrc = useMemo(() => {
    if (!currentUrl) return '';
    if (browseMode === 'proxy') {
      return `/api/proxy?url=${encodeURIComponent(currentUrl)}`;
    }
    return currentUrl;
  }, [currentUrl, browseMode]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
            Google <span className="text-[#FF5500]">Unblocked Browser</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Search with Google or open any website privately with referrer stripping and zero stored cookies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#161113] p-1">
            <button
              type="button"
              onClick={() => setBrowseMode('direct')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                browseMode === 'direct'
                  ? 'bg-gradient-to-r from-[#FF5500] to-[#DC2626] text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Google Direct</span>
            </button>
            <button
              type="button"
              onClick={() => setBrowseMode('proxy')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                browseMode === 'proxy'
                  ? 'bg-gradient-to-r from-[#FF5500] to-[#DC2626] text-white'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Private Proxy</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleClearHistory}
            title="Clear browser session history"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/10 bg-[#161113] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-[#DC2626]/50 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5 text-[#FF6B1A]" aria-hidden="true" />
            <span>Wipe Session</span>
          </button>
        </div>
      </div>

      {/* Browser Window Shell */}
      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#161113]">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#1D1518] px-3 py-2.5 sm:px-4">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBack}
              disabled={historyIndex <= 0}
              aria-label="Back"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-35 disabled:pointer-events-none"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={historyIndex >= history.length - 1}
              aria-label="Forward"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-35 disabled:pointer-events-none"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (currentUrl) {
                  setIsLoading(true);
                  setReloadNonce((n) => n + 1);
                }
              }}
              disabled={!currentUrl}
              aria-label="Reload"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-35 disabled:pointer-events-none"
            >
              <RotateCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-[#FF5500]' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleHome}
              aria-label="Google Browser Home"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleToolbarSubmit} className="flex flex-1 items-center gap-2 min-w-[220px]">
            <div className="relative flex-1">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#FF6B1A]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Search Google or enter a web address..."
                aria-label="Google Search or web URL"
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0B090A] pl-8 pr-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#FF5500] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-9 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-4 text-xs font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
            >
              Go
            </button>
          </form>

          {currentUrl && (
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              aria-label="Open URL in new browser tab"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03] text-zinc-300 transition-colors hover:border-white/20 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Google Start Screen or Live Viewport */}
        {!currentUrl ? (
          <div className="flex min-h-[540px] flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-3 select-none font-display text-6xl font-extrabold tracking-tight sm:text-7xl">
              <span className="text-[#4285F4]">G</span>
              <span className="text-[#EA4335]">o</span>
              <span className="text-[#FBBC05]">o</span>
              <span className="text-[#4285F4]">g</span>
              <span className="text-[#34A853]">l</span>
              <span className="text-[#EA4335]">e</span>
            </div>
            <p className="text-xs font-medium text-zinc-400">
              Private Unblocked Browser · Referrer & Cookies Hidden
            </p>

            <form
              onSubmit={handleGoogleHomeSubmit}
              className="mt-6 flex w-full max-w-xl items-center gap-2"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={homeQuery}
                  onChange={(e) => setHomeQuery(e.target.value)}
                  placeholder="Search Google or enter URL..."
                  aria-label="Search Google"
                  className="h-12 w-full rounded-xl border border-white/12 bg-[#0B090A] pl-11 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF5500] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-12 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-[#FF5500] to-[#DC2626] px-6 text-sm font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
              >
                Google Search
              </button>
            </form>

            <div className="mt-8 grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
              {BOOKMARKS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.url, item.mode)}
                  className="flex flex-col items-start rounded-xl border border-white/8 bg-[#1E1619] px-4 py-3 text-left transition-colors hover:border-[#FF5500]/50 hover:bg-[#261B1F]"
                >
                  <span className="text-sm font-semibold text-zinc-100">{item.label}</span>
                  <span className="mt-0.5 text-xs text-zinc-400">
                    {item.mode === 'proxy' ? 'Private Proxy' : 'Direct'} · Web
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative h-[68vh] min-h-[540px] w-full bg-white">
            <iframe
              ref={iframeRef}
              key={`${frameSrc}-${reloadNonce}`}
              src={frameSrc}
              title="O.J Games Google Browser Viewport"
              referrerPolicy="no-referrer"
              onLoad={() => setIsLoading(false)}
              sandbox={
                browseMode === 'proxy'
                  ? 'allow-scripts allow-forms allow-popups'
                  : 'allow-scripts allow-same-origin allow-forms allow-popups allow-fullscreen'
              }
              className="h-full w-full border-0"
            />
          </div>
        )}
      </div>
    </section>
  );
}

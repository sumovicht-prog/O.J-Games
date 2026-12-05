import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 12000;

function isPrivateOrReservedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIP(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (net.isIPv4(normalized)) {
    return isPrivateOrReservedIPv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true;
    }
    if (normalized.startsWith('ff')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mappedV4 = normalized.slice(7);
      if (net.isIPv4(mappedV4)) {
        return isPrivateOrReservedIPv4(mappedV4);
      }
      return true;
    }
    return false;
  }
  return true;
}

async function validateTargetUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('UNSUPPORTED_SCHEME');
  }

  if (parsed.username || parsed.password) {
    throw new Error('RESTRICTED_URL');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('RESTRICTED_HOST');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIP(host)) {
      throw new Error('RESTRICTED_HOST');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length) {
    throw new Error('UNREACHABLE_HOST');
  }
  for (const record of records) {
    if (isPrivateOrReservedIP(record.address)) {
      throw new Error('RESTRICTED_HOST');
    }
  }

  return parsed;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderProxyErrorPage(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="referrer" content="no-referrer" />
  <title>${escapeHtmlAttr(title)}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #0b090a;
      color: #f4f4f5;
      font-family: system-ui, -apple-system, sans-serif;
      padding: 24px;
    }
    .card {
      max-width: 460px;
      width: 100%;
      background: #161113;
      border: 1px solid rgba(255, 85, 0, 0.35);
      border-radius: 14px;
      padding: 24px;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 18px;
      color: #ff6a2b;
    }
    p {
      margin: 0;
      font-size: 14px;
      line-height: 1.6;
      color: #a1a1aa;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtmlAttr(title)}</h1>
    <p>${escapeHtmlAttr(message)}</p>
  </div>
</body>
</html>`;
}

function injectProxyBridge(html: string, finalUrl: string): string {
  let cleaned = html
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, '')
    .replace(/<meta[^>]+http-equiv=["']?x-frame-options["']?[^>]*>/gi, '')
    .replace(/<meta[^>]+name=["']?referrer["']?[^>]*>/gi, '');

  const privacyMeta = `<meta name="referrer" content="no-referrer">`;
  const baseTag = `<base href="${escapeHtmlAttr(finalUrl)}" target="_self">`;
  const bridgeScript = `<script>
(function() {
  document.addEventListener('click', function(e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) return;
    try {
      var resolved = new URL(href, document.baseURI).href;
      if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
        e.preventDefault();
        window.parent.postMessage({ type: 'oj-browser-navigate', url: resolved }, '*');
      }
    } catch (_) {}
  }, true);

  document.addEventListener('submit', function(e) {
    var form = e.target;
    if (!form || !form.action) return;
    var method = (form.method || 'GET').toUpperCase();
    if (method !== 'GET') return;
    try {
      var actionUrl = new URL(form.getAttribute('action') || window.location.href, document.baseURI);
      var data = new FormData(form);
      data.forEach(function(val, key) {
        if (typeof val === 'string') actionUrl.searchParams.set(key, val);
      });
      if (actionUrl.protocol === 'http:' || actionUrl.protocol === 'https:') {
        e.preventDefault();
        window.parent.postMessage({ type: 'oj-browser-navigate', url: actionUrl.href }, '*');
      }
    } catch (_) {}
  }, true);
})();
</script>`;

  if (/<head[^>]*>/i.test(cleaned)) {
    cleaned = cleaned.replace(/<head[^>]*>/i, (match) => `${match}\n${privacyMeta}\n${baseTag}\n${bridgeScript}`);
  } else {
    cleaned = `<head>${privacyMeta}${baseTag}${bridgeScript}</head>${cleaned}`;
  }

  return cleaned;
}

async function fetchWithSafeRedirects(initialUrl: URL): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let res: globalThis.Response;
    try {
      // Forward zero client cookies, IPs, or referrers upstream
      res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          DNT: '1',
        },
      });
    } finally {
      clearTimeout(timer);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return { response: res, finalUrl: currentUrl.toString() };
      }
      const nextRaw = new URL(location, currentUrl).toString();
      currentUrl = await validateTargetUrl(nextRaw);
      continue;
    }

    return { response: res, finalUrl: currentUrl.toString() };
  }

  throw new Error('TOO_MANY_REDIRECTS');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), interest-cohort=()');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res
        .status(400)
        .type('html')
        .send(renderProxyErrorPage('Missing Address', 'Enter a web address or search query to browse.'));
      return;
    }

    try {
      const validated = await validateTargetUrl(rawUrl);
      const { response: upstream, finalUrl } = await fetchWithSafeRedirects(validated);

      const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';
      const contentLengthHeader = Number(upstream.headers.get('content-length') || '0');
      if (contentLengthHeader > MAX_BODY_BYTES) {
        res
          .status(413)
          .type('html')
          .send(renderProxyErrorPage('Page Too Large', 'This page is larger than the browser preview limit.'));
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > MAX_BODY_BYTES) {
        res
          .status(413)
          .type('html')
          .send(renderProxyErrorPage('Page Too Large', 'This page is larger than the browser preview limit.'));
        return;
      }

      const buffer = Buffer.from(arrayBuf);
      // Strip tracking and info-leaking headers
      res.removeHeader('X-Frame-Options');
      res.removeHeader('Set-Cookie');
      res.removeHeader('Server');
      res.removeHeader('Via');
      res.setHeader('Cache-Control', 'no-store');

      if (contentType.toLowerCase().includes('text/html')) {
        const html = buffer.toString('utf8');
        const proxiedHtml = injectProxyBridge(html, finalUrl);
        res.status(upstream.status).type('text/html; charset=utf-8').send(proxiedHtml);
        return;
      }

      res.status(upstream.status).type(contentType).send(buffer);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      const message =
        code === 'RESTRICTED_HOST' || code === 'RESTRICTED_URL'
          ? 'This address cannot be opened here.'
          : code === 'INVALID_URL' || code === 'UNSUPPORTED_SCHEME'
            ? 'Please enter a valid web address.'
            : 'Unable to load this page right now. Try switching to Direct Frame or searching on Google.';
      res.status(502).type('html').send(renderProxyErrorPage('Page Unavailable', message));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`O.J Games running on port ${PORT}`);
  });
}

startServer();

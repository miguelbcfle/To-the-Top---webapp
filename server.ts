import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = IS_PROD ? Number(process.env.PORT) || 3000 : 3000;

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

const ITUNES_CACHE_TTL_MS = 30 * 60 * 1000;
const ITUNES_CACHE_MAX_SIZE = 500;
const itunesCache = new Map<string, CacheEntry>();

function getCached(key: string): unknown | undefined {
  const entry = itunesCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    itunesCache.delete(key);
    return undefined;
  }
  return entry.payload;
}

function setCached(key: string, payload: unknown): void {
  if (itunesCache.size >= ITUNES_CACHE_MAX_SIZE) {
    const oldestKey = itunesCache.keys().next().value;
    if (oldestKey !== undefined) {
      itunesCache.delete(oldestKey);
    }
  }
  itunesCache.set(key, {
    expiresAt: Date.now() + ITUNES_CACHE_TTL_MS,
    payload,
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Server-side proxy for iTunes Search API (avoids browser CORS & caches repeated lookups)
  app.get('/api/itunes-search', async (req, res) => {
    const rawTerm = typeof req.query.term === 'string' ? req.query.term.trim() : '';
    if (!rawTerm || rawTerm.length > 160) {
      res.status(400).json({ error: 'Invalid search term', resultCount: 0, results: [] });
      return;
    }

    const parsedLimit = Number.parseInt(
      typeof req.query.limit === 'string' ? req.query.limit : '25',
      10
    );
    const limit = Number.isFinite(parsedLimit)
      ? Math.max(1, Math.min(50, parsedLimit))
      : 25;

    const cacheKey = `${rawTerm.toLowerCase()}|${limit}`;
    const cached = getCached(cacheKey);
    if (cached !== undefined) {
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(cached);
      return;
    }

    const upstreamParams = new URLSearchParams({
      term: rawTerm,
      media: 'music',
      entity: 'song',
      limit: String(limit),
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);

    try {
      const upstream = await fetch(
        `https://itunes.apple.com/search?${upstreamParams.toString()}`,
        {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'TopOfTheSlidePWA/1.0',
          },
        }
      );
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.status(502).json({ error: 'Upstream iTunes error', resultCount: 0, results: [] });
        return;
      }

      const data = await upstream.json();
      setCached(cacheKey, data);
      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json(data);
    } catch {
      clearTimeout(timeout);
      res.status(504).json({ error: 'iTunes lookup timed out', resultCount: 0, results: [] });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Top of the Slide server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

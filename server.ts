import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateWeatherAIReply, buildIntentGroundedReply } from './src/server/weatherKnowledgeEngine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// AI Studio requires server on port 3000 (0.0.0.0). Default to 3000.
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '5mb' }));

// GET /downloads/SkyCast-Weather-v2.5.apk or /api/download-apk
app.get(['/downloads/SkyCast-Weather-v2.5.apk', '/api/download-apk'], (_req: Request, res: Response) => {
  const apkPath = path.resolve(__dirname, 'public/downloads/SkyCast-Weather-v2.5.apk');
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', 'attachment; filename="SkyCast-Weather-v2.5.apk"');
  res.sendFile(apkPath);
});

// GET /api/rainviewer/public/weather-maps.json endpoint for real-time radar and satellite timeline
let cachedRainViewer: { data: any; timestamp: number } | null = null;
app.get('/api/rainviewer/public/weather-maps.json', async (_req: Request, res: Response) => {
  const now = Date.now();
  if (cachedRainViewer && now - cachedRainViewer.timestamp < 60000) {
    res.setHeader('Content-Type', 'application/json');
    res.json(cachedRainViewer.data);
    return;
  }
  try {
    const rainRes = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
      headers: {
        'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
        'Accept': 'application/json',
      },
    });
    if (!rainRes.ok) {
      throw new Error(`RainViewer upstream returned ${rainRes.status}`);
    }
    const data = await rainRes.json();
    cachedRainViewer = { data, timestamp: now };
    res.setHeader('Content-Type', 'application/json');
    res.json(data);
  } catch (err: any) {
    console.warn('RainViewer proxy notice:', err?.message || err);
    if (cachedRainViewer) {
      res.setHeader('Content-Type', 'application/json');
      res.json(cachedRainViewer.data);
      return;
    }
    res.status(502).json({ error: 'RainViewer upstream telemetry unavailable' });
  }
});

// Health check endpoint for Cloud Run and container readiness
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'skycast', timestamp: new Date().toISOString() });
});

// GET /api/open-meteo/* endpoint to proxy queries to Open-Meteo API
// Uses RegExp to guarantee full compatibility with both Express 4 and Express 5 (where un-named wildcards throw)
app.get(/^\/api\/open-meteo(?:\/(.*))?$/, async (req: Request, res: Response) => {
  try {
    const rawUrl = req.originalUrl || req.url;
    let targetPath = rawUrl.replace(/^\/api\/open-meteo/, '');
    if (!targetPath.startsWith('/')) {
      targetPath = '/' + targetPath;
    }
    // Prevent protocol-relative URL overrides (e.g. //attacker.com) while keeping upstream host strictly fixed
    targetPath = targetPath.replace(/^\/{2,}/, '/');
    const upstreamUrl = `https://api.open-meteo.com${targetPath}`;

    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
        'Accept': 'application/json',
      },
    });
    if (!upstreamRes.ok) {
      res.status(upstreamRes.status).json({ error: `Open-Meteo upstream returned status ${upstreamRes.status}` });
      return;
    }
    const data = await upstreamRes.json();
    res.setHeader('Content-Type', 'application/json');
    res.json(data);
  } catch (err: any) {
    console.warn('Open-Meteo proxy notice:', err?.message || err);
    res.status(502).json({ error: 'Open-Meteo proxy unavailable' });
  }
});

// GET /api/geocoding-open-meteo/* endpoint to proxy queries to Geocoding Open-Meteo API
// Uses RegExp to guarantee full compatibility with both Express 4 and Express 5
app.get(/^\/api\/geocoding-open-meteo(?:\/(.*))?$/, async (req: Request, res: Response) => {
  try {
    const rawUrl = req.originalUrl || req.url;
    let targetPath = rawUrl.replace(/^\/api\/geocoding-open-meteo/, '');
    if (!targetPath.startsWith('/')) {
      targetPath = '/' + targetPath;
    }
    // Prevent protocol-relative URL overrides while keeping upstream host strictly fixed
    targetPath = targetPath.replace(/^\/{2,}/, '/');
    const upstreamUrl = `https://geocoding-api.open-meteo.com${targetPath}`;

    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
        'Accept': 'application/json',
      },
    });
    if (!upstreamRes.ok) {
      res.status(upstreamRes.status).json({ error: `Geocoding upstream returned status ${upstreamRes.status}` });
      return;
    }
    const data = await upstreamRes.json();
    res.setHeader('Content-Type', 'application/json');
    res.json(data);
  } catch (err: any) {
    console.warn('Geocoding Open-Meteo proxy notice:', err?.message || err);
    res.status(502).json({ error: 'Geocoding Open-Meteo proxy unavailable' });
  }
});

// GET /api/reverse-geocode endpoint for high-accuracy locality detection
app.get('/api/reverse-geocode', async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lon = parseFloat(req.query.lon as string);

  if (isNaN(lat) || isNaN(lon)) {
    res.status(400).json({ error: 'Valid lat and lon query parameters are required' });
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1&zoom=18`;
    const osmRes = await fetch(url, {
      headers: {
        'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
        'Accept-Language': 'en',
      },
    });

    if (!osmRes.ok) {
      throw new Error(`Nominatim reverse returned status ${osmRes.status}`);
    }

    const data = await osmRes.json();
    res.json(data);
  } catch (err: any) {
    console.warn('Server reverse geocoding notice:', err?.message || err);
    res.status(502).json({ error: err?.message || 'Reverse geocoding unavailable' });
  }
});

// GET /api/search-localities endpoint for searching Karnataka localities, villages, and towns
app.get('/api/search-localities', async (req: Request, res: Response) => {
  const q = ((req.query.q as string) || '').trim();
  if (!q) {
    res.json([]);
    return;
  }

  try {
    const isKannada = /[\u0C80-\u0CFF]/.test(q);
    const queryTerm = isKannada
      ? `${q}, ಕರ್ನಾಟಕ`
      : q.toLowerCase().includes('karnataka') ? q : `${q}, Karnataka`;

    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      queryTerm
    )}&format=json&addressdetails=1&limit=12&countrycodes=in&viewbox=74.0,18.5,78.6,11.5`;

    let data: any[] = [];
    const osmRes = await fetch(url, {
      headers: {
        'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
        'Accept-Language': isKannada ? 'kn,en;q=0.8' : 'en',
      },
    });

    if (osmRes.ok) {
      data = await osmRes.json();
    }

    // Fallback: If no results with appended state name, search query directly in India biased to Karnataka box
    if (!Array.isArray(data) || data.length === 0) {
      const fallbackUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        q
      )}&format=json&addressdetails=1&limit=12&countrycodes=in&viewbox=74.0,18.5,78.6,11.5`;
      const fallbackRes = await fetch(fallbackUrl, {
        headers: {
          'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)',
          'Accept-Language': isKannada ? 'kn,en;q=0.8' : 'en',
        },
      });
      if (fallbackRes.ok) {
        data = await fallbackRes.json();
      }
    }

    res.json(data);
  } catch (err: any) {
    console.warn('Server locality search notice:', err?.message || err);
    res.status(502).json({ error: err?.message || 'Locality search unavailable' });
  }
});

// POST /api/gemini/chat endpoint
app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  try {
    const { message, language = 'auto', history = [], context = {} } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Query message is required.' });
      return;
    }

    const result = await generateWeatherAIReply({
      message,
      language,
      history,
      context,
    });
    res.json(result);
  } catch (error: any) {
    console.error('Gemini chat error:', error);
    const fallback = buildIntentGroundedReply(
      req.body?.message || '',
      req.body?.language || 'auto',
      req.body?.context || {}
    );
    res.json({
      reply: fallback,
      model: 'skycast-weather-engine',
      detectedLanguage: /[\u0C80-\u0CFF]/.test(fallback) ? 'kn' : 'en',
      errorNotice: error?.message || 'Error occurred',
    });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite middleware mounted in development mode.');
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    console.log(`Serving static production files from ${distPath}`);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SkyCast full-stack server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

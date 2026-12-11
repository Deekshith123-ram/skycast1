// Vercel Serverless Function: Proxy & CDN-cache EUMETSAT Meteosat-9 IODC imagery for Karnataka
const KARNATAKA_EUMETSAT_BBOX_3857 = '7792364.355529,893463.751013,9239517.735842,2511525.234846';
const memCache: Record<string, { buffer: Buffer; timestamp: number }> = {};

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const type = req.query?.type === 'precip' ? 'precip' : 'clouds';
  const now = Date.now();
  const cached = memCache[type];

  if (cached && now - cached.timestamp < 5 * 60 * 1000) {
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).send(cached.buffer);
  }

  const wmsLayer = type === 'precip' ? 'msg_iodc:h63' : 'msg_iodc:ir108';
  const url =
    `https://view.eumetsat.int/geoserver/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap` +
    `&LAYERS=${wmsLayer}&SRS=EPSG:3857&BBOX=${KARNATAKA_EUMETSAT_BBOX_3857}` +
    `&WIDTH=512&HEIGHT=573&FORMAT=image/png&TRANSPARENT=true`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const upstreamRes = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SkyCastWeatherApp/2.5 (Karnataka-Live-Weather)' },
    });

    if (!upstreamRes.ok) {
      throw new Error(`EUMETSAT WMS returned status ${upstreamRes.status}`);
    }

    const ct = upstreamRes.headers.get('content-type') || '';
    if (!ct.includes('image/png')) {
      throw new Error(`EUMETSAT WMS returned unexpected content-type: ${ct}`);
    }

    const buffer = Buffer.from(await upstreamRes.arrayBuffer());
    memCache[type] = { buffer, timestamp: Date.now() };

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).send(buffer);
  } catch (err: any) {
    console.warn(`Vercel EUMETSAT ${type} overlay notice:`, err?.message || err);
    if (cached) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      return res.status(200).send(cached.buffer);
    }
    return res.status(502).json({ error: 'EUMETSAT satellite overlay temporarily unavailable' });
  } finally {
    clearTimeout(timer);
  }
}

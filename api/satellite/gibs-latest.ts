// Vercel Serverless Function: Resolve latest valid populated NASA GIBS VIIRS TrueColor swath date for Karnataka
let cachedGibsMeta: { date: string; layer: string; tileUrl: string; checkedAt: number } | null = null;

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

  const now = Date.now();
  if (cachedGibsMeta && now - cachedGibsMeta.checkedAt < 30 * 60 * 1000) {
    res.setHeader('Cache-Control', 'public, max-age=900, s-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json(cachedGibsMeta);
  }

  const layer = 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';
  for (let offset = 0; offset <= 3; offset++) {
    const d = new Date(Date.now() - offset * 86400000);
    const dateStr = d.toISOString().slice(0, 10);
    const probeUrl = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layer}/default/${dateStr}/GoogleMapsCompatible_Level9/6/29/45.jpg`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const r = await fetch(probeUrl, { signal: controller.signal });
      if (r.ok) {
        const buf = await r.arrayBuffer();
        if (buf.byteLength > 2500) {
          cachedGibsMeta = {
            date: dateStr,
            layer,
            tileUrl: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layer}/default/${dateStr}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
            checkedAt: now,
          };
          res.setHeader('Cache-Control', 'public, max-age=900, s-maxage=1800, stale-while-revalidate=3600');
          return res.status(200).json(cachedGibsMeta);
        }
      }
    } catch {
      // Try earlier date
    } finally {
      clearTimeout(timer);
    }
  }

  const fallbackDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600');
  return res.status(200).json({
    date: fallbackDate,
    layer,
    tileUrl: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layer}/default/${fallbackDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
    checkedAt: now,
  });
}

// Vercel Serverless Function: Search Karnataka localities, villages, and towns via Nominatim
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

  const q = String(req.query?.q || '').trim();
  if (!q) {
    return res.status(200).json([]);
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

    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=600');
    return res.status(200).json(data);
  } catch (err: any) {
    console.warn('Vercel locality search notice:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'Locality search unavailable' });
  }
}

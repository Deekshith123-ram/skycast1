// Vercel Serverless Function: High-accuracy reverse geocoding via OpenStreetMap Nominatim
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

  const lat = parseFloat(String(req.query?.lat ?? ''));
  const lon = parseFloat(String(req.query?.lon ?? ''));

  if (isNaN(lat) || isNaN(lon)) {
    return res.status(400).json({ error: 'Valid lat and lon query parameters are required' });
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
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    return res.status(200).json(data);
  } catch (err: any) {
    console.warn('Vercel reverse geocoding notice:', err?.message || err);
    return res.status(502).json({ error: err?.message || 'Reverse geocoding unavailable' });
  }
}

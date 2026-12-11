import { SatelliteFrame } from '../types/weather';

export interface RainViewerData {
  version: string;
  generated: number;
  host: string;
  radar: {
    past: Array<{ time: number; path: string }>;
    nowcast?: Array<{ time: number; path: string }>;
  };
  satellite?: {
    infrared?: Array<{ time: number; path: string }>;
  };
}

export interface INSATSectorProduct {
  id: string;
  name: string;
  satellite: 'INSAT-3D' | 'INSAT-3DR' | 'INSAT-3DS';
  channel: 'Thermal IR1' | 'Water Vapour' | 'Visible' | 'RGB Color Composite' | 'Rapid Scan';
  description: string;
  imageUrl: string;
  fallbackUrl: string;
  updateFrequency: string;
  resolution: string;
  recommendedUse: string;
}

// Verified Indian Meteorological Department INSAT-3D/3DR satellite products
export const INSAT_PRODUCTS: INSATSectorProduct[] = [
  {
    id: 'insat_ir1',
    name: 'INSAT-3D Asia Sector — Thermal Infrared (IR1)',
    satellite: 'INSAT-3D',
    channel: 'Thermal IR1',
    description: 'Measures cloud-top temperatures 24/7 (day and night). Cold high-altitude clouds appear bright white, highlighting deep convective storms and cyclones over Karnataka and the Indian subcontinent.',
    imageUrl: 'https://mausam.imd.gov.in/Satellite/3Dasiasec_ir1.jpg',
    fallbackUrl: 'https://satellite.imd.gov.in/img/3Dasiasec_ir1.jpg',
    updateFrequency: 'Every 30 minutes',
    resolution: '4 km at nadir',
    recommendedUse: 'Night & Day cloud tracking, storm intensity monitoring',
  },
  {
    id: 'insat_wv',
    name: 'INSAT-3D Asia Sector — Water Vapour Channel',
    satellite: 'INSAT-3D',
    channel: 'Water Vapour',
    description: 'Captures moisture distribution in the middle and upper troposphere (500–200 hPa). Crucial for monitoring upper-air jet streams, trough lines, and moisture transport over the Arabian Sea and Bay of Bengal.',
    imageUrl: 'https://mausam.imd.gov.in/Satellite/3Dasiasec_wv.jpg',
    fallbackUrl: 'https://satellite.imd.gov.in/img/3Dasiasec_wv.jpg',
    updateFrequency: 'Every 30 minutes',
    resolution: '8 km',
    recommendedUse: 'Atmospheric moisture flow, monsoon trough lines',
  },
  {
    id: 'insat_vis',
    name: 'INSAT-3D Asia Sector — High-Resolution Visible',
    satellite: 'INSAT-3D',
    channel: 'Visible',
    description: 'Direct solar optical reflectance of cloud formations and land features. Provides the highest spatial fidelity for daytime cloud morphology, fog over plains, and thunderstorm cells.',
    imageUrl: 'https://mausam.imd.gov.in/Satellite/3Dasiasec_vis.jpg',
    fallbackUrl: 'https://satellite.imd.gov.in/img/3Dasiasec_vis.jpg',
    updateFrequency: 'Daytime only (every 30 mins)',
    resolution: '1 km',
    recommendedUse: 'Daytime optical cloud boundaries, fog and haze tracking',
  },
  {
    id: 'insat_rapid',
    name: 'INSAT-3DR Rapid Scan — India Sector IR',
    satellite: 'INSAT-3DR',
    channel: 'Rapid Scan',
    description: 'High-frequency rapid scanning of the Indian landmass from INSAT-3DR geostationary orbital slot (74°E), capturing fast-developing convective cloud clusters and sea-breeze convergence.',
    imageUrl: 'https://mausam.imd.gov.in/Satellite/rswmo_ir1.jpg',
    fallbackUrl: 'https://satellite.imd.gov.in/img/rswmo_ir1.jpg',
    updateFrequency: 'Every 15 minutes',
    resolution: '4 km',
    recommendedUse: 'Rapid thunderstorm development, localized Karnataka rain bands',
  },
];

// Helper to format timestamps to IST
export function formatIST(unixTimestampSec: number): string {
  const date = new Date(unixTimestampSec * 1000);
  return date.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }) + ' IST (' + date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }) + ')';
}

export function getRelativeTimeString(unixTimestampSec: number): string {
  const diffSec = Math.floor(Date.now() / 1000) - unixTimestampSec;
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  return `${diffHours}h ${diffMin % 60}m ago`;
}

// Fetch real satellite and radar timeline frames from RainViewer
export async function fetchSatelliteRadarFrames(): Promise<{
  host: string;
  frames: SatelliteFrame[];
  generatedTime: number;
}> {
  try {
    const directUrl = 'https://api.rainviewer.com/public/weather-maps.json';
    const proxyUrl = '/api/rainviewer/public/weather-maps.json';
    let res: Response;
    try {
      res = await fetch(proxyUrl);
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        res = await fetch(directUrl);
      }
    } catch {
      res = await fetch(directUrl);
    }
    if (!res.ok) {
      throw new Error(`RainViewer API returned status ${res.status}`);
    }
    const data: RainViewerData = await res.json();
    const host = data.host || 'https://tilecache.rainviewer.com';

    // Prioritize radar past frames (genuine real observations)
    const radarPast = data.radar?.past || [];
    const frames: SatelliteFrame[] = radarPast.map((item) => ({
      time: item.time,
      path: item.path,
      formattedTime: formatIST(item.time),
      relativeTime: getRelativeTimeString(item.time),
      type: 'radar',
    }));

    // If satellite infrared frames are available in data, we can also use them
    const satIR = data.satellite?.infrared || [];
    if (satIR.length > 0) {
      satIR.forEach((item) => {
        frames.push({
          time: item.time,
          path: item.path,
          formattedTime: formatIST(item.time),
          relativeTime: getRelativeTimeString(item.time),
          type: 'satellite',
        });
      });
    }

    // Sort chronologically
    frames.sort((a, b) => a.time - b.time);

    // Cache verified RainViewer response locally
    try {
      localStorage.setItem('skycast_rainviewer_cache', JSON.stringify({ host, frames, generatedTime: data.generated }));
    } catch {}

    return {
      host,
      frames,
      generatedTime: data.generated,
    };
  } catch (err) {
    console.warn('Failed to fetch RainViewer timeline, checking cache:', err);
    try {
      const cached = localStorage.getItem('skycast_rainviewer_cache');
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}

    // Fallback safely with empty frames so we don't attempt loading broken or expired hashes
    return {
      host: 'https://tilecache.rainviewer.com',
      frames: [],
      generatedTime: Math.floor(Date.now() / 1000),
    };
  }
}

// Calculate NASA GIBS valid date string (YYYY-MM-DD)
export function getGibsDateString(daysOffset = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysOffset);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate NASA GIBS Tile URL for TrueColor Clouds
export function getNasaGibsTileUrl(layer: 'NOAA20' | 'NOAA21' | 'MODIS_Aqua' = 'NOAA20', dateStr?: string): string {
  const date = dateStr || getGibsDateString(1);
  const layerName =
    layer === 'NOAA21'
      ? 'VIIRS_NOAA21_CorrectedReflectance_TrueColor'
      : layer === 'MODIS_Aqua'
      ? 'MODIS_Aqua_CorrectedReflectance_TrueColor'
      : 'VIIRS_NOAA20_CorrectedReflectance_TrueColor';

  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layerName}/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
}

// Generate NASA GIBS Tile URL for Thermal Infrared (Band I5 Brightness Temperature)
export function getNasaGibsThermalIRUrl(dateStr?: string): string {
  const date = dateStr || getGibsDateString(1);
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_Brightness_Temp_BandI5_Day/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`;
}

export interface GibsMeta {
  date: string;
  layer: string;
  tileUrl: string;
}

export async function fetchLatestGibsMeta(): Promise<GibsMeta> {
  const fallbackDate = getGibsDateString(1);
  const fallback: GibsMeta = {
    date: fallbackDate,
    layer: 'VIIRS_NOAA20_CorrectedReflectance_TrueColor',
    tileUrl: getNasaGibsTileUrl('NOAA20', fallbackDate),
  };

  try {
    const res = await fetch('/api/satellite/gibs-latest');
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (data?.tileUrl) {
        return data as GibsMeta;
      }
    }
  } catch {}

  return fallback;
}

// Bounding box matching /api/satellite/eumetsat-overlay EPSG:3857 image
export const EUMETSAT_KARNATAKA_BOUNDS: [[number, number], [number, number]] = [
  [8, 70],
  [22, 83],
];

const KARNATAKA_EUMETSAT_BBOX_3857 = '7792364.355529,893463.751013,9239517.735842,2511525.234846';

export function getDirectEumetsatWmsUrl(type: 'clouds' | 'precip'): string {
  const wmsLayer = type === 'precip' ? 'msg_iodc:h63' : 'msg_iodc:ir108';
  return (
    `https://view.eumetsat.int/geoserver/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap` +
    `&LAYERS=${wmsLayer}&SRS=EPSG:3857&BBOX=${KARNATAKA_EUMETSAT_BBOX_3857}` +
    `&WIDTH=512&HEIGHT=573&FORMAT=image/png&TRANSPARENT=true`
  );
}

/**
 * Fetches genuine real-time Meteosat-9 Indian Ocean IR108 satellite imagery via /api/satellite/eumetsat-overlay?type=clouds
 * (with direct CORS-enabled EUMETSAT GeoServer fallback) and converts warm clear-sky/ground pixels smoothly to transparent alpha.
 */
export async function fetchEumetsatCloudDataUrl(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  try {
    let res: Response | null = null;
    try {
      const proxyRes = await fetch('/api/satellite/eumetsat-overlay?type=clouds');
      const proxyCt = proxyRes.headers.get('content-type') || '';
      if (proxyRes.ok && proxyCt.includes('image/png')) {
        res = proxyRes;
      }
    } catch {
      // Fall back to direct EUMETSAT WMS below
    }

    if (!res) {
      res = await fetch(getDirectEumetsatWmsUrl('clouds'));
    }

    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('image/png')) return null;

    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode EUMETSAT IR image'));
        el.src = objUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 640;
      canvas.height = img.naturalHeight || 716;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // IR108: dark = warm surface/clear sky, bright = cold cloud tops
      const maxCloudRow = Math.max(0, canvas.height - 12);
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (y >= maxCloudRow || lum < 110 || data[i + 3] === 0) {
            data[i + 3] = 0;
          } else {
            const norm = Math.min(1, (lum - 110) / 135);
            data[i] = Math.round(224 + norm * 31);
            data[i + 1] = Math.round(238 + norm * 17);
            data[i + 2] = 255;
            data[i + 3] = Math.round(Math.pow(norm, 0.85) * 238);
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch (err) {
    console.warn('EUMETSAT cloud overlay notice:', err);
    return null;
  }
}

export interface SpatialGridPoint {
  lat: number;
  lon: number;
  cloudCover: number;      // 0..100 %
  cloudHigh: number;       // 0..100 %
  cloudMid: number;        // 0..100 %
  cloudLow: number;        // 0..100 %
  precipitation: number;   // current mm
  rainProb: number;        // 0..100 %
  precipitationSum: number;// daily mm
  windSpeed: number;       // km/h
  windDirection: number;   // deg
  temperature: number;     // °C
}

export interface KarnatakaSpatialTelemetry {
  points: SpatialGridPoint[];
  fetchedAt: number;
  formattedTime: string;
}

// 6x6 regular coordinate mesh covering Karnataka & adjacent coastal Arabian Sea
const KARNATAKA_GRID_COORDS: Array<{ lat: number; lon: number }> = (() => {
  const pts: Array<{ lat: number; lon: number }> = [];
  const lats = [11.6, 12.9, 14.2, 15.5, 16.9, 18.4];
  const lons = [73.9, 74.8, 75.7, 76.6, 77.5, 78.4];
  for (const lat of lats) {
    for (const lon of lons) {
      pts.push({ lat, lon });
    }
  }
  return pts;
})();

const SPATIAL_CACHE_KEY = 'skycast_karnataka_spatial_grid_v1';

export async function fetchKarnatakaSpatialTelemetry(): Promise<KarnatakaSpatialTelemetry> {
  try {
    const lats = KARNATAKA_GRID_COORDS.map((p) => p.lat.toFixed(2)).join(',');
    const lons = KARNATAKA_GRID_COORDS.map((p) => p.lon.toFixed(2)).join(',');
    const upstreamUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation,rain,wind_speed_10m,wind_direction_10m` +
      `&daily=precipitation_probability_max,precipitation_sum` +
      `&forecast_days=1&timezone=Asia%2FKolkata`;

    const proxyUrl = upstreamUrl.replace('https://api.open-meteo.com', '/api/open-meteo');
    let res: Response;
    try {
      res = await fetch(proxyUrl);
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        res = await fetch(upstreamUrl);
      }
    } catch {
      res = await fetch(upstreamUrl);
    }

    if (!res.ok) {
      throw new Error(`Spatial telemetry returned status ${res.status}`);
    }

    const raw = await res.json();
    const items = Array.isArray(raw) ? raw : [raw];
    const points: SpatialGridPoint[] = KARNATAKA_GRID_COORDS.map((coord, idx) => {
      const item = items[idx] || {};
      const cur = item.current || {};
      const daily = item.daily || {};
      return {
        lat: coord.lat,
        lon: coord.lon,
        cloudCover: Number(cur.cloud_cover ?? 0),
        cloudHigh: Number(cur.cloud_cover_high ?? 0),
        cloudMid: Number(cur.cloud_cover_mid ?? 0),
        cloudLow: Number(cur.cloud_cover_low ?? 0),
        precipitation: Number(cur.precipitation ?? cur.rain ?? 0),
        rainProb: Number(daily.precipitation_probability_max?.[0] ?? (cur.precipitation > 0 ? 75 : Math.round((cur.cloud_cover ?? 0) * 0.45))),
        precipitationSum: Number(daily.precipitation_sum?.[0] ?? 0),
        windSpeed: Number(cur.wind_speed_10m ?? 10),
        windDirection: Number(cur.wind_direction_10m ?? 250),
        temperature: Number(cur.temperature_2m ?? 27),
      };
    });

    const nowSec = Math.floor(Date.now() / 1000);
    const result: KarnatakaSpatialTelemetry = {
      points,
      fetchedAt: Date.now(),
      formattedTime: formatIST(nowSec),
    };

    try {
      localStorage.setItem(SPATIAL_CACHE_KEY, JSON.stringify(result));
    } catch {}

    return result;
  } catch (err) {
    console.warn('Spatial telemetry fetch notice, checking cache:', err);
    try {
      const cached = localStorage.getItem(SPATIAL_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as KarnatakaSpatialTelemetry;
        if (parsed && Array.isArray(parsed.points) && parsed.points.length > 0) {
          return parsed;
        }
      }
    } catch {}

    return {
      points: [],
      fetchedAt: Date.now(),
      formattedTime: formatIST(Math.floor(Date.now() / 1000)),
    };
  }
}

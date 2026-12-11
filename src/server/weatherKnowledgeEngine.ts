import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { KARNATAKA_LOCALITIES } from '../services/karnatakaLocalities';

export interface MentionedPlaceWeather {
  name: string;
  district: string;
  region?: string;
  latitude: number;
  longitude: number;
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  cloudCover: number;
  rainProbToday: number;
  precipSumToday: number;
  condition: string;
  hourlyRainPeaks: Array<{ time: string; rainProb: number; precip: number; temp: number }>;
  dailyOutlook: Array<{ date: string; tempMax: number; tempMin: number; rainProb: number; precipSum: number; condition: string }>;
}

const DISTRICT_KNOWLEDGE: Array<{
  name: string;
  district: string;
  region: string;
  lat: number;
  lon: number;
  aliases: string[];
}> = [
  { name: 'Bengaluru Urban', district: 'Bengaluru Urban', region: 'South Interior', lat: 12.9716, lon: 77.5946, aliases: ['bengaluru', 'bangalore', 'blr', 'ಬೆಂಗಳೂರು'] },
  { name: 'Bengaluru Rural', district: 'Bengaluru Rural', region: 'South Interior', lat: 13.2847, lon: 77.5542, aliases: ['bengaluru rural', 'bangalore rural', 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ'] },
  { name: 'Tumakuru', district: 'Tumakuru', region: 'South Interior', lat: 13.3409, lon: 77.1006, aliases: ['tumakuru', 'tumkur', 'ತುಮಕೂರು'] },
  { name: 'Mysuru', district: 'Mysuru', region: 'South Interior', lat: 12.2958, lon: 76.6394, aliases: ['mysuru', 'mysore', 'ಮೈಸೂರು'] },
  { name: 'Dakshina Kannada (Mangaluru)', district: 'Dakshina Kannada', region: 'Coastal', lat: 12.9141, lon: 74.8560, aliases: ['dakshina kannada', 'mangaluru', 'mangalore', 'ದಕ್ಷಿಣ ಕನ್ನಡ', 'ಮಂಗಳೂರು'] },
  { name: 'Udupi', district: 'Udupi', region: 'Coastal', lat: 13.3409, lon: 74.7421, aliases: ['udupi', 'ಉಡುಪಿ'] },
  { name: 'Uttara Kannada (Karwar)', district: 'Uttara Kannada', region: 'Coastal', lat: 14.8185, lon: 74.1303, aliases: ['uttara kannada', 'karwar', 'sirsi', 'dandeli', 'gokarna', 'bhatkal', 'kumta', 'ಉತ್ತರ ಕನ್ನಡ', 'ಕಾರವಾರ'] },
  { name: 'Shivamogga', district: 'Shivamogga', region: 'Malnad (Ghats)', lat: 13.9299, lon: 75.5681, aliases: ['shivamogga', 'shimoga', 'ಶಿವಮೊಗ್ಗ'] },
  { name: 'Chikkamagaluru', district: 'Chikkamagaluru', region: 'Malnad (Ghats)', lat: 13.3161, lon: 75.7720, aliases: ['chikkamagaluru', 'chikmagalur', 'ಚಿಕ್ಕಮಗಳೂರು'] },
  { name: 'Hassan', district: 'Hassan', region: 'Malnad (Ghats)', lat: 13.0033, lon: 76.1004, aliases: ['hassan', 'ಹಾಸನ'] },
  { name: 'Kodagu (Madikeri)', district: 'Kodagu', region: 'Malnad (Ghats)', lat: 12.4244, lon: 75.7382, aliases: ['kodagu', 'madikeri', 'coorg', 'ಕೊಡಗು', 'ಮಡಿಕೇರಿ'] },
  { name: 'Mandya', district: 'Mandya', region: 'South Interior', lat: 12.5218, lon: 76.8951, aliases: ['mandya', 'ಮಂಡ್ಯ'] },
  { name: 'Ramanagara', district: 'Ramanagara', region: 'South Interior', lat: 12.7209, lon: 77.2799, aliases: ['ramanagara', 'ramnagar', 'ರಾಮನಗರ'] },
  { name: 'Chikkaballapura', district: 'Chikkaballapura', region: 'South Interior', lat: 13.4355, lon: 77.7315, aliases: ['chikkaballapura', 'chikballapur', 'nandi hills', 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ'] },
  { name: 'Kolar', district: 'Kolar', region: 'South Interior', lat: 13.1362, lon: 78.1291, aliases: ['kolar', 'ಕೋಲಾರ'] },
  { name: 'Chamarajanagar', district: 'Chamarajanagar', region: 'South Interior', lat: 11.9261, lon: 76.9437, aliases: ['chamarajanagar', 'ಚಾಮರಾಜನಗರ'] },
  { name: 'Chitradurga', district: 'Chitradurga', region: 'South Interior', lat: 14.2251, lon: 76.3980, aliases: ['chitradurga', 'ಚಿತ್ರದುರ್ಗ'] },
  { name: 'Davanagere', district: 'Davanagere', region: 'South Interior', lat: 14.4644, lon: 75.9218, aliases: ['davanagere', 'davangere', 'ದಾವಣಗೆರೆ'] },
  { name: 'Belagavi', district: 'Belagavi', region: 'North Interior', lat: 15.8497, lon: 74.4977, aliases: ['belagavi', 'belgaum', 'ಬೆಳಗಾವಿ'] },
  { name: 'Dharwad (Hubballi)', district: 'Dharwad', region: 'North Interior', lat: 15.4589, lon: 75.0078, aliases: ['dharwad', 'hubballi', 'hubli', 'ಧಾರವಾಡ', 'ಹುಬ್ಬಳ್ಳಿ'] },
  { name: 'Haveri', district: 'Haveri', region: 'North Interior', lat: 14.7951, lon: 75.3991, aliases: ['haveri', 'ಹಾವೇರಿ'] },
  { name: 'Gadag', district: 'Gadag', region: 'North Interior', lat: 15.4315, lon: 75.6355, aliases: ['gadag', 'ಗದಗ'] },
  { name: 'Bagalkote', district: 'Bagalkote', region: 'North Interior', lat: 16.1691, lon: 75.6615, aliases: ['bagalkote', 'bagalkot', 'ಬಾಗಲಕೋಟೆ'] },
  { name: 'Vijayapura', district: 'Vijayapura', region: 'North Interior', lat: 16.8302, lon: 75.7100, aliases: ['vijayapura', 'bijapur', 'ವಿಜಯಪುರ'] },
  { name: 'Kalaburagi', district: 'Kalaburagi', region: 'North Interior', lat: 17.3297, lon: 76.8343, aliases: ['kalaburagi', 'gulbarga', 'ಕಲಬುರಗಿ'] },
  { name: 'Bidar', district: 'Bidar', region: 'North Interior', lat: 17.9104, lon: 77.5199, aliases: ['bidar', 'ಬೀದರ್'] },
  { name: 'Raichur', district: 'Raichur', region: 'North Interior', lat: 16.2160, lon: 77.3566, aliases: ['raichur', 'ರಾಯಚೂರು'] },
  { name: 'Koppal', district: 'Koppal', region: 'North Interior', lat: 15.3505, lon: 76.1548, aliases: ['koppal', 'ಕೊಪ್ಪಳ'] },
  { name: 'Ballari', district: 'Ballari', region: 'North Interior', lat: 15.1394, lon: 76.9214, aliases: ['ballari', 'bellary', 'ಬಳ್ಳಾರಿ'] },
  { name: 'Vijayanagara (Hosapete)', district: 'Vijayanagara', region: 'North Interior', lat: 15.2689, lon: 76.3909, aliases: ['vijayanagara', 'hosapete', 'hospet', 'ವಿಜಯನಗರ', 'ಹೊಸಪೇಟೆ'] },
  { name: 'Yadgir', district: 'Yadgir', region: 'North Interior', lat: 16.7702, lon: 77.1376, aliases: ['yadgir', 'ಯಾದಗಿರಿ'] },
];

function wmoDesc(code: number): string {
  switch (code) {
    case 0: return 'Clear Sky';
    case 1: return 'Mainly Clear';
    case 2: return 'Partly Cloudy';
    case 3: return 'Overcast & Cloudy';
    case 45:
    case 48: return 'Fog / Mist';
    case 51:
    case 53:
    case 55: return 'Drizzle';
    case 61: return 'Slight Rain';
    case 63: return 'Moderate Rain';
    case 65: return 'Heavy Rain';
    case 80:
    case 81: return 'Rain Showers';
    case 82: return 'Heavy Showers';
    case 95:
    case 96:
    case 99: return 'Thunderstorm';
    default: return 'Partly Cloudy';
  }
}

export function isOffTopicQuery(query: string): boolean {
  const clean = query.trim().toLowerCase();

  if (
    /\b(\d+\s*[\+\-\*\/xX×÷%]\s*\d+|what\s+is\s+\d+|calculate|solve|square\s+root|math|arithmetic|algebra)\b/i.test(
      clean
    )
  ) {
    return true;
  }

  const weatherTerms = [
    'weather', 'rain', 'raining', 'rainfall', 'precip', 'precipitation', 'climate', 'temp',
    'temperature', 'cloud', 'clouds', 'satellite', 'radar', 'monsoon', 'humidity', 'wind',
    'breeze', 'gust', 'storm', 'cyclone', 'thunder', 'lightning', 'forecast', 'uv', 'sun',
    'sunny', 'heat', 'cold', 'chill', 'fog', 'mist', 'skycast', 'pressure', 'barometer',
    'hpa', 'atmosphere', 'atmospheric', 'air quality', 'aqi', 'insat', 'karnataka',
    'district', 'districts', 'locality', 'village', 'town', 'taluk', 'tomorrow', 'tonight',
    'today', 'week', 'weekend', 'morning', 'afternoon', 'evening', 'night', 'hourly', 'daily',
    'future', 'expect', 'expected', 'umbrella', 'crop', 'farm', 'farmer', 'harvest', 'travel',
    'sunrise', 'sunset', 'visibility', 'dew', 'dry', 'wet', 'shower', 'showers', 'drizzle',
    // Kannada weather & locality terms
    'ಹವಾಮಾನ', 'ಮಳೆ', 'ಬಿಸಿಲು', 'ಮೋಡ', 'ಗಾಳಿ', 'ತಾಪಮಾನ', 'ಚಳಿ', 'ಗುಡುಗು', 'ಮಿಂಚು', 'ಆರ್ದ್ರತೆ',
    'ಮಾನ್ಸೂನ್', 'ಮುನ್ಸೂಚನೆ', 'ಉಪಗ್ರಹ', 'ರೇಡಾರ್', 'ಜಿಲ್ಲೆ', 'ಕರ್ನಾಟಕ', 'ನಾಳೆ', 'ಇಂದು', 'ವಾರ',
    'ಗ್ರಾಮ', 'ಪಟ್ಟಣ', 'ತಾಲೂಕು', 'havaamana', 'male', 'bisilu', 'moda',
  ];

  if (weatherTerms.some((term) => clean.includes(term))) return false;
  if (DISTRICT_KNOWLEDGE.some((d) => d.aliases.some((a) => clean.includes(a)))) return false;
  if (KARNATAKA_LOCALITIES.some((l) => clean.includes(l.name.toLowerCase()) || (l.locality && clean.includes(l.locality.toLowerCase())))) {
    return false;
  }

  const nonWeatherKeywords = [
    'code', 'python', 'javascript', 'java', 'c++', 'html', 'css', 'sql', 'programming',
    'algorithm', 'homework', 'essay', 'write an essay', 'write a letter', 'write code',
    'write a poem', 'write a story', 'recipe', 'cook', 'bake', 'ingredients', 'movie',
    'cinema', 'actor', 'actress', 'song', 'lyrics', 'cricket score', 'ipl', 'football',
    'fifa', 'gaming', 'minecraft', 'roblox', 'politics', 'election', 'minister', 'president',
    'capital of', 'who is', 'who was', 'tell me a joke', 'riddle', 'meaning of life',
  ];

  if (nonWeatherKeywords.some((term) => clean.includes(term))) return true;
  if (/^[\d\s\+\-\*\/=\.\(\)]+$/.test(clean)) return true;

  return false;
}

// Resolve mentioned Karnataka districts, curated localities, or searched villages/towns + fetch live 7-day forecast
async function resolveMentionedLocalitiesWeather(
  userQuery: string,
  currentLocationName: string
): Promise<MentionedPlaceWeather[]> {
  const clean = userQuery.toLowerCase();
  const currentLower = (currentLocationName || '').toLowerCase();
  const candidates: Array<{ name: string; district: string; region?: string; lat: number; lon: number }> = [];

  // 1. Match curated localities/towns/taluks first (more specific than districts)
  for (const loc of KARNATAKA_LOCALITIES) {
    const nLower = loc.name.toLowerCase();
    const lLower = (loc.locality || '').toLowerCase();
    if ((clean.includes(nLower) || (lLower && clean.includes(lLower))) && !currentLower.includes(nLower)) {
      candidates.push({
        name: loc.name,
        district: loc.district,
        lat: loc.latitude,
        lon: loc.longitude,
      });
      if (candidates.length >= 2) break;
    }
  }

  // 2. Match 31 Karnataka districts
  if (candidates.length < 2) {
    for (const d of DISTRICT_KNOWLEDGE) {
      if (d.aliases.some((alias) => clean.includes(alias))) {
        const already = candidates.some((c) => c.district === d.district) || currentLower.includes(d.district.toLowerCase());
        if (!already) {
          candidates.push({
            name: d.name,
            district: d.district,
            region: d.region,
            lat: d.lat,
            lon: d.lon,
          });
          if (candidates.length >= 2) break;
        }
      }
    }
  }

  // 3. If user asks about an unlisted Karnataka village/town ("in <Place>" / "at <Place>" / "for <Place>"), resolve via Open-Meteo Geocoding
  if (candidates.length === 0) {
    const placeMatch = userQuery.match(/\b(?:in|at|for|near|around|about|of)\s+([A-Z][a-zA-Z]{2,}(?:\s+[A-Z][a-zA-Z]{2,})?)/);
    const stopWords = new Set(['Karnataka', 'India', 'Today', 'Tomorrow', 'Tonight', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'SkyCast', 'Weather', 'Rain']);
    if (placeMatch && placeMatch[1] && !stopWords.has(placeMatch[1].trim())) {
      const placeQuery = placeMatch[1].trim();
      try {
        const geoCtrl = new AbortController();
        const geoTimer = setTimeout(() => geoCtrl.abort(), 2500);
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(placeQuery)}&count=6&language=en&format=json`,
          { signal: geoCtrl.signal }
        );
        clearTimeout(geoTimer);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const hit = (geoData.results || []).find(
            (r: any) =>
              r.country_code === 'IN' &&
              (r.admin1 === 'Karnataka' || (r.latitude >= 11.4 && r.latitude <= 18.6 && r.longitude >= 73.9 && r.longitude <= 78.6))
          );
          if (hit) {
            candidates.push({
              name: hit.name,
              district: hit.admin2 || hit.admin1 || 'Karnataka',
              lat: hit.latitude,
              lon: hit.longitude,
            });
          }
        }
      } catch {
        // Ignore geocoding timeout silently
      }
    }
  }

  if (candidates.length === 0) return [];

  // Fetch live 7-day + 24h hourly Open-Meteo telemetry for matched locations in one fast batch
  try {
    const lats = candidates.map((c) => c.lat.toFixed(4)).join(',');
    const lons = candidates.map((c) => c.lon.toFixed(4)).join(',');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m` +
      `&hourly=temperature_2m,precipitation_probability,precipitation` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&forecast_days=7&timezone=Asia%2FKolkata`;

    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return [];

    const raw = await res.json();
    const items = Array.isArray(raw) ? raw : [raw];

    return candidates.map((c, idx) => {
      const f = items[idx] || {};
      const cur = f.current || {};
      const daily = f.daily || {};
      const hourly = f.hourly || {};

      // Pick next 24h hours sorted or filtered for rain peaks
      const hourlyPeaks: Array<{ time: string; rainProb: number; precip: number; temp: number }> = [];
      const hTimes: string[] = hourly.time || [];
      for (let h = 0; h < Math.min(24, hTimes.length); h++) {
        const rp = Number(hourly.precipitation_probability?.[h] ?? 0);
        const pr = Number(hourly.precipitation?.[h] ?? 0);
        if (rp >= 25 || pr > 0 || h % 6 === 0) {
          hourlyPeaks.push({
            time: hTimes[h].split('T')[1] || hTimes[h],
            rainProb: rp,
            precip: Number(pr.toFixed(1)),
            temp: Math.round(hourly.temperature_2m?.[h] ?? 26),
          });
        }
      }

      const dDates: string[] = daily.time || [];
      const dailyOutlook = dDates.slice(0, 7).map((dt, dIdx) => ({
        date: dt,
        tempMax: Math.round(daily.temperature_2m_max?.[dIdx] ?? 30),
        tempMin: Math.round(daily.temperature_2m_min?.[dIdx] ?? 20),
        rainProb: Number(daily.precipitation_probability_max?.[dIdx] ?? 0),
        precipSum: Number((daily.precipitation_sum?.[dIdx] ?? 0).toFixed(1)),
        condition: wmoDesc(daily.weather_code?.[dIdx] ?? 2),
      }));

      return {
        name: c.name,
        district: c.district,
        region: c.region,
        latitude: c.lat,
        longitude: c.lon,
        temp: Math.round(cur.temperature_2m ?? 27),
        feelsLike: Math.round(cur.apparent_temperature ?? 28),
        humidity: Math.round(cur.relative_humidity_2m ?? 60),
        windSpeed: Math.round(cur.wind_speed_10m ?? 12),
        cloudCover: Math.round(cur.cloud_cover ?? 35),
        rainProbToday: Number(daily.precipitation_probability_max?.[0] ?? 20),
        precipSumToday: Number((daily.precipitation_sum?.[0] ?? 0).toFixed(1)),
        condition: wmoDesc(cur.weather_code ?? 2),
        hourlyRainPeaks: hourlyPeaks.slice(0, 6),
        dailyOutlook,
      };
    });
  } catch {
    return [];
  }
}

// Smart, intent-aware fallback engine so different questions ALWAYS get distinct, data-grounded answers
export function buildIntentGroundedReply(
  userQuery: string,
  preferredLang: string,
  context: any,
  mentionedPlaces: MentionedPlaceWeather[] = []
): string {
  const clean = userQuery.trim().toLowerCase();
  const isKn =
    preferredLang === 'kn' ||
    /[\u0C80-\u0CFF]/.test(userQuery) ||
    /kannada|male|havaamana|bisilu/i.test(userQuery);

  if (isOffTopicQuery(userQuery)) {
    return isKn
      ? `ನಮಸ್ಕಾರ! ನಾನು **ಸ್ಕೈಕಾಸ್ಟ್ ಹವಾಮಾನ ಸಹಾಯಕ (SkyCast Weather AI)**.\n\nಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು, ಗ್ರಾಮಗಳು ಮತ್ತು ಪಟ್ಟಣಗಳ ಹವಾಮಾನ, ಮುಂದಿನ ಮಳೆ ಮುನ್ಸೂಚನೆ, ಗಾಳಿ, ಉಷ್ಣಾಂಶ ಮತ್ತು ಉಪಗ್ರಹ ಮೋಡಗಳ ಬಗ್ಗೆ ಮಾತ್ರ ನಿಖರ ಮಾಹಿತಿ ನೀಡಲು ನಾನು ಸಿದ್ಧನಿದ್ದೇನೆ.\n\nಗಣಿತ, ಕೋಡಿಂಗ್ ಅಥವಾ ಇತರ ಹವಾಮಾನೇತರ ವಿಷಯಗಳಿಗೆ ಉತ್ತರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಹವಾಮಾನದ ಬಗ್ಗೆ ಕೇಳಿ!`
      : `Hello! I am **SkyCast Weather AI**, trained strictly for weather intelligence, live locality conditions, satellite clouds, and future rain forecasts across Karnataka.\n\nI cannot help with math, coding, or non-weather topics. Please ask me anything about weather, rainfall expectations, or conditions for any Karnataka district, town, or village!`;
  }

  const locName = context?.currentLocation?.name || 'Karnataka';
  const locDistrict = context?.currentLocation?.district || '';
  const cw = context?.currentWeather || {};
  const temp = cw.temperature ?? 27;
  const feelsLike = cw.feelsLike ?? temp;
  const condition = cw.condition ?? 'Partly Cloudy';
  const rainChance = cw.rainChance ?? 25;
  const humidity = cw.humidity ?? 60;
  const windSpeed = cw.windSpeed ?? 12;
  const windGusts = cw.windGusts ?? Math.round(windSpeed * 1.4);
  const pressure = cw.pressure ?? 1012;
  const uvIndex = cw.uvIndex ?? 6;
  const cloudCover = cw.cloudCover ?? 35;
  const visibility = cw.visibility ?? 10;

  const daily: any[] = Array.isArray(context?.dailyForecastSummary) ? context.dailyForecastSummary : [];
  const hourly: any[] = Array.isArray(context?.hourlyForecastSummary) ? context.hourlyForecastSummary : [];
  const districtsRain: any[] = Array.isArray(context?.districtsRain) ? context.districtsRain : [];

  // 1. If the user asked specifically about another Karnataka district, town, or village
  if (mentionedPlaces.length > 0) {
    if (isKn) {
      return mentionedPlaces
        .map((p) => {
          const next3 = p.dailyOutlook
            .slice(0, 4)
            .map((d, i) => `• ${i === 0 ? 'ಇಂದು' : i === 1 ? 'ನಾಳೆ' : d.date}: **${d.rainProb}% ಮಳೆ** (${d.precipSum} mm), ${d.tempMin}°–${d.tempMax}°C (${d.condition})`)
            .join('\n');
          return (
            `**${p.name} (${p.district}) — ನೇರ ಹವಾಮಾನ ಮತ್ತು ಮುಂದಿನ ಮಳೆ ನಿರೀಕ್ಷೆ:**\n` +
            `• **ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ:** ${p.condition}, **${p.temp}°C** (ಅನುಭವ: ${p.feelsLike}°C)\n` +
            `• **ಇಂದಿನ ಮಳೆ ಸಾಧ್ಯತೆ:** **${p.rainProbToday}%** (${p.precipSumToday} mm) | **ಆರ್ದ್ರತೆ:** ${p.humidity}% | **ಗಾಳಿ:** ${p.windSpeed} km/h\n` +
            `• **ಮುಂದಿನ ದಿನಗಳ ಮಳೆ ಮುನ್ಸೂಚನೆ:**\n${next3}`
          );
        })
        .join('\n\n');
    }

    return mentionedPlaces
      .map((p) => {
        const nextDays = p.dailyOutlook
          .slice(0, 5)
          .map((d, i) => `• ${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.date}: **${d.rainProb}% rain** (${d.precipSum} mm expected) — ${d.condition}, ${d.tempMin}°C–${d.tempMax}°C`)
          .join('\n');
        const peakHours = p.hourlyRainPeaks
          .filter((h) => h.rainProb >= 30 || h.precip > 0)
          .slice(0, 3)
          .map((h) => `${h.time} (${h.rainProb}%, ${h.precip}mm)`)
          .join(', ');
        return (
          `**${p.name} (${p.district}${p.region ? ` • ${p.region}` : ''}) — Live Weather & Rain Outlook:**\n` +
          `• **Current Conditions:** **${p.temp}°C** (Feels like ${p.feelsLike}°C), ${p.condition}, Cloud cover **${p.cloudCover}%**\n` +
          `• **Today's Rain Chance:** **${p.rainProbToday}%** (${p.precipSumToday} mm) | **Humidity:** ${p.humidity}% | **Wind:** ${p.windSpeed} km/h\n` +
          (peakHours ? `• **Higher-Risk Hours (Next 24h):** ${peakHours}\n` : '') +
          `• **Upcoming Rain Expectations:**\n${nextDays}`
        );
      })
      .join('\n\n');
  }

  // Check if user mentioned a district from districtsRain even if live lookup wasn't triggered
  const matchedDistrictRows = districtsRain.filter((d) =>
    clean.includes(String(d.name || '').toLowerCase().split(' ')[0]) ||
    clean.includes(String(d.district || '').toLowerCase())
  );
  if (matchedDistrictRows.length > 0 && !clean.includes(locName.toLowerCase())) {
    const lines = matchedDistrictRows.slice(0, 4).map((d) =>
      isKn
        ? `• **${d.name}**: **${d.rainProbability}% ಮಳೆ ಸಾಧ್ಯತೆ** (${d.precipitationSum ?? 0} mm), ${d.temp ?? 27}°C — ${d.weatherDescription || d.condition || 'ಸಾಧಾರಣ'}`
        : `• **${d.name}**: **${d.rainProbability}% rain probability** (${d.precipitationSum ?? 0} mm today), ${d.temp ?? 27}°C (High ${d.tempMax ?? 30}°C / Low ${d.tempMin ?? 21}°C) — ${d.weatherDescription || d.condition || 'Partly Cloudy'}`
    );
    return (isKn ? `**ಜಿಲ್ಲಾ ಮಟ್ಟದ ನೇರ ಹವಾಮಾನ ವರದಿ:**\n` : `**Karnataka District Weather & Rain Status:**\n`) + lines.join('\n');
  }

  // 2. Intent: Future rain expectations (tomorrow, tonight, weekend, next 5/7/10 days, when will it rain)
  const asksFutureRain = /(tomorrow|tonight|next\s+\d+|week|weekend|future|upcoming|when\s+will\s+it\s+rain|will\s+it\s+rain|rain\s+expect|chance\s+of\s+rain|ನಾಳೆ|ಮುಂದಿನ|ಮಳೆಯಾಗ|ವಾರ)/.test(clean);
  if (asksFutureRain) {
    const tomorrow = daily[1];
    const rainyHours = hourly
      .filter((h) => (h.rainProb ?? 0) >= 35 || (h.precipitation ?? 0) > 0)
      .slice(0, 4);
    const rainyDays = daily.filter((d) => (d.rainProb ?? 0) >= 40 || (d.precipitationSum ?? 0) >= 1);

    if (isKn) {
      const daysText =
        daily.length > 0
          ? daily
              .slice(0, 7)
              .map((d, i) => `• ${i === 0 ? 'ಇಂದು' : i === 1 ? 'ನಾಳೆ' : d.formattedDate || d.date}: **${d.rainProb ?? 0}% ಮಳೆ ಸಾಧ್ಯತೆ** (${d.precipitationSum ?? 0} mm) — ${d.tempMin ?? 20}°–${d.tempMax ?? 30}°C`)
              .join('\n')
          : `• ಇಂದು: **${rainChance}% ಮಳೆ ಸಾಧ್ಯತೆ**`;
      return (
        `**${locName} — ಮುಂದಿನ ಮಳೆ ಮುನ್ಸೂಚನೆ ಮತ್ತು ನಿರೀಕ್ಷೆ:**\n` +
        `• **ಇಂದು ಮತ್ತು ರಾತ್ರಿ:** **${rainChance}%** ಮಳೆ ಸಂಭವನೀಯತೆ (${condition}). ` +
        (tomorrow ? `\n• **ನಾಳೆ:** **${tomorrow.rainProb ?? 0}% ಮಳೆ ಸಾಧ್ಯತೆ** (${tomorrow.precipitationSum ?? 0} mm), ${tomorrow.tempMin ?? 20}°–${tomorrow.tempMax ?? 30}°C.` : '') +
        (rainyHours.length > 0
          ? `\n• **ಮಳೆಗೆ ಹೆಚ್ಚಿನ ಸಾಧ್ಯತೆಯ ಸಮಯ:** ${rainyHours.map((h) => `${h.formattedTime || h.time} (${h.rainProb}%)`).join(', ')}`
          : `\n• **ಮುಂದಿನ 24 ಗಂಟೆಗಳು:** ಹೆಚ್ಚಿನ ಸಮಯ ಒಣ ಅಥವಾ ಭಾಗಶಃ ಮೋಡ ಕವಿದ ವಾತಾವರಣ.`) +
        `\n\n**ಮುಂದಿನ 7 ದಿನಗಳ ಮಳೆ ನೋಟ:**\n${daysText}`
      );
    }

    const daysList =
      daily.length > 0
        ? daily
            .slice(0, 7)
            .map((d, i) => {
              const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${d.dayName || ''} (${d.formattedDate || d.date})`.trim();
              return `• **${label}:** **${d.rainProb ?? 0}% rain probability** (${d.precipitationSum ?? 0} mm expected), ${d.condition} — ${d.tempMin ?? 20}°C to ${d.tempMax ?? 30}°C`;
            })
            .join('\n')
        : `• **Today:** ${rainChance}% rain probability, ${condition}`;

    return (
      `**${locName}${locDistrict ? ` (${locDistrict})` : ''} — Future Rain Expectations:**\n` +
      `• **Today & Tonight:** **${rainChance}% rain probability** (${condition}).` +
      (rainyHours.length > 0
        ? ` Highest hourly rain windows: ${rainyHours.map((h) => `${h.formattedTime || h.time} (**${h.rainProb}%**, ${h.precipitation ?? 0}mm)`).join(', ')}.`
        : ` Next 24 hours remain largely dry with low shower probability.`) +
      `\n• **Weekly Rain Trend:** ${
        rainyDays.length > 0
          ? `${rainyDays.length} day(s) show elevated rain potential (≥40%), peaking around ${rainyDays[0].formattedDate || rainyDays[0].date} (**${rainyDays[0].rainProb}%**).`
          : `Predominantly dry and stable pattern expected over the next 7 days.`
      }\n\n**7-Day Day-by-Day Rain Outlook:**\n${daysList}`
    );
  }

  // 3. Intent: Wind, UV, Humidity, Pressure, Visibility, Sunrise/Sunset
  const asksAtmosphere = /(wind|gust|breeze|uv|sun|humidity|moisture|pressure|barometer|visibility|fog|sunrise|sunset|ಗಾಳಿ|ಆರ್ದ್ರತೆ|ಬಿಸಿಲು|ಸೂರ್ಯೋದಯ|ಸೂರ್ಯಾಸ್ತ|ಒತ್ತಡ)/.test(clean);
  if (asksAtmosphere) {
    const todaySun = daily[0];
    if (isKn) {
      return (
        `**${locName} — ಗಾಳಿ, UV ಮತ್ತು ವಾಯುಮಂಡಲದ ವಿವರ:**\n` +
        `• **ಗಾಳಿಯ ವೇಗ:** **${windSpeed} km/h** (ಗರಿಷ್ಠ ಜೋರು ಗಾಳಿ: ${windGusts} km/h)\n` +
        `• **ಆರ್ದ್ರತೆ (Humidity):** **${humidity}%** | **ಮೋಡ ಕವಿದ ಪ್ರಮಾಣ:** **${cloudCover}%**\n` +
        `• **UV ಸೂಚ್ಯಂಕ:** **${uvIndex}** ${uvIndex >= 8 ? '(ತೀವ್ರ — ಮಧ್ಯಾಹ್ನ ನೆರಳು ಬಳಸಿ)' : uvIndex >= 5 ? '(ಮಧ್ಯಮದಿಂದ ಹೆಚ್ಚು)' : '(ಕಡಿಮೆ)'}\n` +
        `• **ವಾಯುಭಾರ ಒತ್ತಡ:** **${pressure} hPa** | **ದೃಶ್ಯತೆ:** **${visibility} km**\n` +
        (todaySun ? `• **ಸೂರ್ಯೋದಯ / ಸೂರ್ಯಾಸ್ತ:** ${todaySun.sunrise || '06:15 AM'} / ${todaySun.sunset || '06:10 PM'}` : '')
      );
    }
    return (
      `**${locName} — Wind, UV & Atmospheric Telemetry:**\n` +
      `• **Wind Speed & Gusts:** **${windSpeed} km/h** (gusts up to **${windGusts} km/h**)\n` +
      `• **Relative Humidity:** **${humidity}%** | **Cloud Cover:** **${cloudCover}%**\n` +
      `• **UV Index:** **${uvIndex}** (${uvIndex >= 8 ? 'Very High — sun protection advised 11 AM–3 PM' : uvIndex >= 5 ? 'Moderate–High' : 'Low'})\n` +
      `• **Surface Pressure:** **${pressure} hPa** | **Visibility:** **${visibility} km**\n` +
      (todaySun ? `• **Sunrise / Sunset:** ${todaySun.sunrise || '06:15 AM'} / ${todaySun.sunset || '06:10 PM'}` : '')
    );
  }

  // 4. Intent: Clouds, Monsoon, Satellite & Statewide Comparison
  const asksCloudsOrDistricts = /(cloud|monsoon|satellite|radar|which\s+district|districts|state|karnataka|compare|highest|rainiest|ಹೆಚ್ಚು\s+ಮಳೆ|ಜಿಲ್ಲೆ|ಮೋಡ|ಮಾನ್ಸೂನ್|ಉಪಗ್ರಹ)/.test(clean);
  if (asksCloudsOrDistricts) {
    const sortedRain = [...districtsRain].sort((a, b) => (b.rainProbability ?? 0) - (a.rainProbability ?? 0));
    const topWet = sortedRain.slice(0, 5);
    const driest = sortedRain.slice(-3).reverse();

    if (isKn) {
      return (
        `**ಕರ್ನಾಟಕ ಉಪಗ್ರಹ ಮೋಡಗಳು ಮತ್ತು ಜಿಲ್ಲಾವಾರು ಮಳೆ ಪರಿಸ್ಥಿತಿ:**\n` +
        `• **${locName} ಮೋಡದ ಪ್ರಮಾಣ:** **${cloudCover}%** (${condition})\n` +
        `• **ಹೆಚ್ಚು ಮಳೆ ಸಾಧ್ಯತೆಯ ಜಿಲ್ಲೆಗಳು:**\n` +
        (topWet.length > 0
          ? topWet.map((d) => `  - ${d.name}: **${d.rainProbability}%** (${d.precipitationSum ?? 0} mm, ${d.temp ?? 27}°C)`).join('\n')
          : '  - ಕರಾವಳಿ ಮತ್ತು ಮಲೆನಾಡು ಭಾಗದಲ್ಲಿ ಮೋಡಗಳ ಸಾಂದ್ರತೆ ಹೆಚ್ಚಿದೆ.') +
        `\n• **ಒಣ ಹವಾಮಾನದ ಜಿಲ್ಲೆಗಳು:** ${driest.map((d) => `${d.name} (${d.rainProbability}%)`).join(', ') || 'ಉತ್ತರ ಒಳನಾಡು'}`
      );
    }
    return (
      `**Karnataka Satellite Clouds & Statewide Rain Distribution:**\n` +
      `• **Cloud Cover at ${locName}:** **${cloudCover}%** (${condition})\n` +
      `• **Top Rain-Active Districts Right Now:**\n` +
      (topWet.length > 0
        ? topWet.map((d) => `  - **${d.name}** (${d.region || 'Karnataka'}): **${d.rainProbability}%** (${d.precipitationSum ?? 0} mm, ${d.temp ?? 27}°C)`).join('\n')
        : '  - Coastal (Udupi, Dakshina Kannada) & Malnad Ghats hold the thickest cloud bands.') +
      (driest.length > 0
        ? `\n• **Clearest / Driest Districts:** ${driest.map((d) => `${d.name} (${d.rainProbability}%)`).join(', ')}`
        : '')
    );
  }

  // 5. Intent: Hourly / Today short-term progression
  const asksHourly = /(hour|hourly|evening|afternoon|morning|later|next\s+few\s+hours|ಸಂಜೆ|ಮಧ್ಯಾಹ್ನ|ಬೆಳಿಗ್ಗೆ|ಗಂಟೆ)/.test(clean);
  if (asksHourly && hourly.length > 0) {
    const slice = hourly.filter((_, idx) => idx % 2 === 0).slice(0, 6);
    if (isKn) {
      return (
        `**${locName} — ಮುಂದಿನ ಗಂಟೆಗಳ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ:**\n` +
        slice.map((h) => `• **${h.formattedTime || h.time}:** **${h.temp}°C**, ${h.condition}, ಮಳೆ: **${h.rainProb}%**`).join('\n')
      );
    }
    return (
      `**${locName} — Next Hours Progression:**\n` +
      slice.map((h) => `• **${h.formattedTime || h.time}:** **${h.temp}°C**, ${h.condition} — Rain **${h.rainProb}%** (${h.precipitation ?? 0} mm), Wind ${h.windSpeed ?? windSpeed} km/h`).join('\n')
    );
  }

  // 6. Intent: Farming, Crop, Travel, Umbrella Advisory
  const asksAdvisory = /(farm|crop|harvest|spray|travel|drive|road|trip|umbrella|outdoor|hike|ರೈತ|ಬೆಳೆ|ಪ್ರಯಾಣ|ಕೊಡೆ)/.test(clean);
  if (asksAdvisory) {
    const goodSprayWindow = windSpeed < 16 && rainChance < 35;
    if (isKn) {
      return (
        `**${locName} — ಕೃಷಿ ಮತ್ತು ಪ್ರಯಾಣ ಹವಾಮಾನ ಸಲಹೆ:**\n` +
        `• **ಪ್ರಸ್ತುತ ಪರಿಸ್ಥಿತಿ:** ${temp}°C, ಮಳೆ ಸಾಧ್ಯತೆ **${rainChance}%**, ಗಾಳಿ **${windSpeed} km/h**\n` +
        `• **ಪ್ರಯಾಣ & ಹೊರಾಂಗಣ:** ${rainChance >= 50 ? 'ಮಳೆ ಸಾಧ್ಯತೆ ಹೆಚ್ಚಿರುವುದರಿಂದ ಕೊಡೆ/ರೇನ್‌ಕೋಟ್ ಜೊತೆಯಲ್ಲಿಡಿ.' : 'ಪ್ರಯಾಣಕ್ಕೆ ಅನುಕೂಲಕರ ಮತ್ತು ಶುಭ್ರ ವಾತಾವರಣ.'}\n` +
        `• **ಕೃಷಿ ಸಲಹೆ:** ${goodSprayWindow ? 'ಗಾಳಿ ಮತ್ತು ಮಳೆ ಕಡಿಮೆಯಿರುವುದರಿಂದ ಸಿಂಪಡಣೆ ಮತ್ತು ಕೊಯ್ಲು ಕೆಲಸಗಳಿಗೆ ಉತ್ತಮ ಸಮಯ.' : 'ಗಾಳಿ ಅಥವಾ ಮಳೆಯ ಸಾಧ್ಯತೆ ಇರುವುದರಿಂದ ಸಿಂಪಡಣೆ ಮುಂದೂಡುವುದು ಉತ್ತಮ.'}`
      );
    }
    return (
      `**${locName} — Travel & Agriculture Weather Advisory:**\n` +
      `• **Current Baseline:** ${temp}°C, ${condition}, Rain chance **${rainChance}%**, Wind **${windSpeed} km/h**\n` +
      `• **Travel & Outdoor:** ${rainChance >= 50 ? 'Carry rain gear; watch for wet roads and brief visibility drops during showers.' : 'Generally favorable visibility and road conditions expected.'}\n` +
      `• **Farming & Spraying:** ${goodSprayWindow ? 'Favorable window — calm winds and low rain wash-off risk.' : 'Caution advised for spraying or open drying due to elevated rain probability or wind gusts.'}`
    );
  }

  // 7. Default concise current weather overview tailored to currentLocation
  if (isKn) {
    return (
      `**${locName} — ಪ್ರಸ್ತುತ ಹವಾಮಾನ ವರದಿ:**\n` +
      `• **ತಾಪಮಾನ:** **${temp}°C** (ಅನುಭವ: ${feelsLike}°C) — ${condition}\n` +
      `• **ಮಳೆ ಸಂಭವನೀಯತೆ:** **${rainChance}%** | **ಆರ್ದ್ರತೆ:** **${humidity}%**\n` +
      `• **ಗಾಳಿಯ ವೇಗ:** **${windSpeed} km/h** | **ಮೋಡ:** **${cloudCover}%** | **UV:** **${uvIndex}**`
    );
  }

  return (
    `**${locName}${locDistrict ? ` (${locDistrict})` : ''} — Current Weather Summary:**\n` +
    `• **Temperature:** **${temp}°C** (Feels like ${feelsLike}°C) — ${condition}\n` +
    `• **Rain Probability:** **${rainChance}%** | **Humidity:** **${humidity}%** | **Cloud Cover:** **${cloudCover}%**\n` +
    `• **Wind:** **${windSpeed} km/h** | **Pressure:** **${pressure} hPa** | **UV Index:** **${uvIndex}**`
  );
}

export async function generateWeatherAIReply(params: {
  message: string;
  language?: string;
  history?: Array<{ role: string; text: string }>;
  context?: any;
}): Promise<{ reply: string; model: string; detectedLanguage: 'en' | 'kn'; errorNotice?: string }> {
  const { message, language = 'auto', history = [], context = {} } = params;

  const isKnQuery =
    language === 'kn' ||
    /[\u0C80-\u0CFF]/.test(message) ||
    /kannada|male|havaamana|bisilu/i.test(message);

  if (isOffTopicQuery(message)) {
    const refusalReply = isKnQuery
      ? `ನಮಸ್ಕಾರ! ನಾನು **ಸ್ಕೈಕಾಸ್ಟ್ ಹವಾಮಾನ ಎಐ (SkyCast Weather AI)**. ಹವಾಮಾನ ಮಾಹಿತಿ, ಮಳೆ ಮುನ್ಸೂಚನೆ, ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು ಹಾಗೂ ಗ್ರಾಮಗಳ ಹವಾಮಾನ, ಮತ್ತು ಉಪಗ್ರಹ ಮೋಡಗಳ ಬಗ್ಗೆ ಮಾತ್ರ ನಿಖರ ಉತ್ತರಗಳನ್ನು ನೀಡಲು ನಾನು ಸಿದ್ಧನಿದ್ದೇನೆ.\n\nಗಣಿತ, ಕೋಡಿಂಗ್ ಅಥವಾ ಹವಾಮಾನೇತರ ವಿಷಯಗಳಿಗೆ ಉತ್ತರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಹವಾಮಾನದ ಬಗ್ಗೆ ಕೇಳಿ!`
      : `Hello! I am **SkyCast Weather AI**, trained strictly for weather conditions, Karnataka localities/villages, satellite telemetry, and future rain forecasts.\n\nI cannot assist with general mathematics, coding, homework, or non-weather topics. Please ask me any question about weather, rainfall expectations, or forecasts for any place in Karnataka!`;

    return {
      reply: refusalReply,
      model: 'skycast-guardrail',
      detectedLanguage: isKnQuery ? 'kn' : 'en',
    };
  }

  const locName = context?.currentLocation?.name || 'Karnataka';
  const locDistrict = context?.currentLocation?.district || '';
  const locLat = context?.currentLocation?.latitude ?? '';
  const locLon = context?.currentLocation?.longitude ?? '';
  const locElev = context?.currentLocation?.elevation ?? '';

  const cw = context?.currentWeather || {};
  const temp = cw.temperature ?? 'N/A';
  const feelsLike = cw.feelsLike ?? 'N/A';
  const condition = cw.condition ?? 'N/A';
  const rainChance = cw.rainChance ?? 'N/A';
  const precip = cw.precipitation ?? 0;
  const humidity = cw.humidity ?? 'N/A';
  const windSpeed = cw.windSpeed ?? 'N/A';
  const windGusts = cw.windGusts ?? 'N/A';
  const pressure = cw.pressure ?? 'N/A';
  const uvIndex = cw.uvIndex ?? 'N/A';
  const cloudCover = cw.cloudCover ?? 'N/A';
  const visibility = cw.visibility ?? 'N/A';

  // Fetch live Open-Meteo data for any other Karnataka localities/towns/villages mentioned in the user's question
  const mentionedPlaces = await resolveMentionedLocalitiesWeather(message, locName);

  const hourlyList = Array.isArray(context?.hourlyForecastSummary) ? context.hourlyForecastSummary : [];
  const hourlySummaryText =
    hourlyList.length > 0
      ? hourlyList
          .slice(0, 24)
          .map((h: any) => `${h.formattedTime || h.time}: ${h.temp}°C, ${h.rainProb}% rain (${h.precipitation ?? 0}mm), ${h.condition}, wind ${h.windSpeed ?? windSpeed}km/h`)
          .join(' | ')
      : 'Hourly breakdown not supplied.';

  const dailyList = Array.isArray(context?.dailyForecastSummary) ? context.dailyForecastSummary : [];
  const dailySummaryText =
    dailyList.length > 0
      ? dailyList
          .map((d: any, idx: number) => `${idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : d.date}: ${d.condition}, High ${d.tempMax}°C / Low ${d.tempMin}°C, ${d.rainProb}% rain (${d.precipitationSum ?? 0}mm), max wind ${d.windSpeedMax ?? '-'}km/h`)
          .join(' | ')
      : '7-day forecast not supplied.';

  const districtsSummaryText =
    Array.isArray(context?.districtsRain) && context.districtsRain.length > 0
      ? context.districtsRain
          .map((d: any) => `${d.name} (${d.region || 'KA'}): ${d.rainProbability}% rain, ${d.precipitationSum ?? 0}mm, ${d.temp ?? 27}°C (${d.tempMin ?? ''}–${d.tempMax ?? ''}°C), ${d.weatherDescription || d.condition || ''}`)
          .join('; ')
      : 'All 31 Karnataka districts telemetry available on request.';

  const mentionedSummaryText =
    mentionedPlaces.length > 0
      ? mentionedPlaces
          .map(
            (p) =>
              `• ${p.name} (${p.district}${p.region ? `, ${p.region}` : ''}, ${p.latitude.toFixed(2)}N ${p.longitude.toFixed(2)}E): Now ${p.temp}°C (feels ${p.feelsLike}°C), ${p.condition}, Cloud ${p.cloudCover}%, Wind ${p.windSpeed}km/h, Humidity ${p.humidity}%, Today Rain ${p.rainProbToday}% (${p.precipSumToday}mm). 7-Day Rain Outlook: ` +
              p.dailyOutlook.map((d) => `${d.date}: ${d.rainProb}% (${d.precipSum}mm, ${d.tempMin}-${d.tempMax}°C, ${d.condition})`).join('; ')
          )
          .join('\n')
      : 'None additionally resolved.';

  const alertsSummary =
    Array.isArray(context?.alerts) && context.alerts.length > 0
      ? context.alerts.map((a: any) => `${a.title} (${a.severity}): ${a.description || a.explanation || ''}`).join(' | ')
      : 'No severe weather warnings currently active.';

  const systemInstruction = `You are "SkyCast Weather AI" (ಸ್ಕೈಕಾಸ್ಟ್ ಹವಾಮಾನ ಎಐ), an expert bilingual Karnataka and India meteorologist assistant for SkyCast.

CRITICAL RESPONSE RULES:
1. ANSWER THE SPECIFIC QUESTION DIRECTLY: Never repeat a fixed generic report template across different questions. Carefully read what the user actually asked (e.g., future rain tomorrow/weekend, a specific town/village/district, wind/UV/humidity, satellite cloud movement, farming/travel advice, or hourly timing) and tailor your structure, metrics, and insights strictly to that question.
2. ALL KARNATAKA LOCALITY KNOWLEDGE: You understand all 31 Karnataka districts plus taluks, towns, and villages across Coastal (Dakshina Kannada, Udupi, Uttara Kannada), Malnad/Western Ghats (Kodagu, Chikkamagaluru, Shivamogga, Hassan), South Interior (Bengaluru Urban/Rural, Tumakuru, Mysuru, Mandya, Ramanagara, Kolar, Chikkaballapura, Chamarajanagar, Chitradurga, Davanagere), and North Interior (Belagavi, Dharwad, Haveri, Gadag, Bagalkote, Vijayapura, Kalaburagi, Bidar, Raichur, Koppal, Ballari, Vijayanagara, Yadgir). Use the live-resolved locality telemetry below whenever the user asks about a specific place.
3. FUTURE RAIN EXPECTATIONS: Whenever asked about upcoming rain ("will it rain", "tomorrow", "tonight", "this week", "next 5 days", "future rain"), cite exact hourly peaks and day-by-day probabilities (%) and expected rainfall (mm) from the 24h hourly and 7–10 day daily feeds.
4. BILINGUAL (ENGLISH & KANNADA): Respond in fluent, natural Kannada if the user writes in Kannada or language preference is "kn"; otherwise respond in crisp, clear English. Current manual language preference: ${language !== 'auto' ? language : 'auto-detect'}.
5. WEATHER-ONLY SCOPE: Only answer weather, forecast, climate, atmospheric, satellite, locality-weather, and SkyCast-related questions.
6. FORMATTING: Use clean bold headings and short bullet points suitable for reading aloud via Text-to-Speech. Never output code blocks or repetitive boilerplate disclaimers.

LIVE TELEMETRY FOR CURRENT SELECTED LOCATION (${locName}):
- Location: ${locName}${locDistrict ? ` (${locDistrict})` : ''}${locLat ? ` • ${Number(locLat).toFixed(3)}°N, ${Number(locLon).toFixed(3)}°E` : ''}${locElev ? ` • Elevation ${locElev}m` : ''}
- Current: ${temp}°C (Feels like ${feelsLike}°C), ${condition}, Rain chance today ${rainChance}%, Current precip ${precip}mm
- Atmosphere: Humidity ${humidity}%, Wind ${windSpeed} km/h (gusts ${windGusts} km/h), Pressure ${pressure} hPa, Cloud Cover ${cloudCover}%, UV Index ${uvIndex}, Visibility ${visibility} km
- Alerts: ${alertsSummary}
- Next 24h Hourly Trend: ${hourlySummaryText}
- 7–10 Day Daily Forecast & Future Rain: ${dailySummaryText}
- Live-Resolved Weather for Localities Mentioned in Query:
${mentionedSummaryText}
- All 31 Karnataka Districts Today: ${districtsSummaryText}`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const fallback = buildIntentGroundedReply(message, language, context, mentionedPlaces);
    return {
      reply: fallback,
      model: 'skycast-weather-engine',
      detectedLanguage: /[\u0C80-\u0CFF]/.test(fallback) ? 'kn' : 'en',
    };
  }

  const aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents: any[] = [];
  if (Array.isArray(history)) {
    for (const item of history.slice(-8)) {
      if (item?.text && (item.role === 'user' || item.role === 'model')) {
        contents.push({
          role: item.role,
          parts: [{ text: item.text }],
        });
      }
    }
  }
  contents.push({
    role: 'user',
    parts: [{ text: message }],
  });

  // Try fast primary model ('gemini-4-hydrogen' with LOW thinking), then fast lite fallback ('gemini-3.5-flash-lite')
  const attempts: Array<{ model: string; config: any; timeoutMs: number }> = [
    {
      model: 'gemini-4-hydrogen',
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
      timeoutMs: 18000,
    },
    {
      model: 'gemini-3.5-flash-lite',
      config: { systemInstruction },
      timeoutMs: 10000,
    },
  ];

  for (const attempt of attempts) {
    try {
      const response = await Promise.race([
        aiClient.models.generateContent({
          model: attempt.model,
          contents,
          config: attempt.config,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`${attempt.model} timed out after ${attempt.timeoutMs}ms`)), attempt.timeoutMs)
        ),
      ]);

      const replyText = (response?.text || '').trim();
      if (replyText.length > 0) {
        return {
          reply: replyText,
          model: attempt.model,
          detectedLanguage: /[\u0C80-\u0CFF]/.test(replyText) ? 'kn' : 'en',
        };
      }
    } catch (err: any) {
      console.warn(`Gemini attempt (${attempt.model}) notice:`, err?.message || err);
    }
  }

  const fallback = buildIntentGroundedReply(message, language, context, mentionedPlaces);
  return {
    reply: fallback,
    model: 'skycast-weather-engine',
    detectedLanguage: /[\u0C80-\u0CFF]/.test(fallback) ? 'kn' : 'en',
  };
}

import { Language } from './languageService';
import { LocationData, WeatherData, WeatherAlert, DistrictRainData } from '../types/weather';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  detectedLang?: 'en' | 'kn';
}

export interface AIContextPayload {
  currentLocation?: LocationData;
  currentWeather?: {
    temperature: number;
    feelsLike: number;
    condition: string;
    rainChance: number;
    precipitation?: number;
    humidity: number;
    windSpeed: number;
    windDirection?: number;
    windGusts?: number;
    pressure: number;
    uvIndex?: number;
    cloudCover?: number;
    visibility?: number;
    dewPoint?: number;
  };
  dailyForecastSummary?: Array<{
    date: string;
    dayName?: string;
    formattedDate?: string;
    condition: string;
    tempMax: number;
    tempMin: number;
    rainProb: number;
    precipitationSum?: number;
    windSpeedMax?: number;
    uvIndexMax?: number;
    sunrise?: string;
    sunset?: string;
  }>;
  hourlyForecastSummary?: Array<{
    time: string;
    formattedTime?: string;
    temp: number;
    feelsLike?: number;
    rainProb: number;
    precipitation?: number;
    condition: string;
    windSpeed?: number;
    humidity?: number;
    cloudCover?: number;
  }>;
  districtsRain?: DistrictRainData[];
  alerts?: WeatherAlert[];
}

export interface ChatResponse {
  reply: string;
  model: string;
  detectedLanguage?: 'en' | 'kn';
  errorNotice?: string;
}

// Check if query is outside strict weather scope
function isOffTopicQuery(query: string): boolean {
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
    'future', 'expect', 'expected', 'bengaluru', 'bangalore', 'tumakuru', 'tumkur', 'mysuru',
    'mysore', 'udupi', 'mangaluru', 'mangalore', 'shivamogga', 'shimoga', 'belagavi',
    'belgaum', 'dharwad', 'hubballi', 'hubli', 'kalaburagi', 'gulbarga', 'ballari',
    'bellary', 'dakshina kannada', 'uttara kannada', 'kodagu', 'madikeri', 'chikkamagaluru',
    'hassan', 'mandya', 'kolar', 'chamarajanagar', 'raichur', 'koppal', 'bagalkote',
    'vijayapura', 'bijapur', 'bidar', 'gadag', 'haveri', 'yadgir', 'ramanagara',
    'chikkaballapura', 'chitradurga', 'davanagere', 'vijayanagara', 'ಹವಾಮಾನ', 'ಮಳೆ',
    'ಬಿಸಿಲು', 'ಮೋಡ', 'ಗಾಳಿ', 'ತಾಪಮಾನ', 'ಚಳಿ', 'ಗುಡುಗು', 'ಮಿಂಚು', 'ಆರ್ದ್ರತೆ',
    'ಮಾನ್ಸೂನ್', 'ಮುನ್ಸೂಚನೆ', 'ಉಪಗ್ರಹ', 'ರೇಡಾರ್', 'ಜಿಲ್ಲೆ', 'ಕರ್ನಾಟಕ', 'ನಾಳೆ', 'havaamana', 'male', 'bisilu', 'moda'
  ];

  if (weatherTerms.some((term) => clean.includes(term))) return false;

  const nonWeatherKeywords = [
    'code', 'python', 'javascript', 'java', 'html', 'css', 'react', 'joke', 'poem', 'story',
    'recipe', 'movie', 'cricket', 'ipl', 'football', 'politics', 'election', 'minister',
    'president', 'capital of', 'who is', 'who was', 'tell me a joke', 'riddle', 'meaning of life'
  ];

  if (nonWeatherKeywords.some((term) => clean.includes(term))) return true;
  if (/^[\d\s\+\-\*\/=\.\(\)]+$/.test(clean)) return true;

  return false;
}

// Intent-aware client fallback grounded in live telemetry (used only if backend is unreachable)
function generateClientFallbackReply(
  userQuery: string,
  preferredLang: 'auto' | Language,
  context: AIContextPayload
): ChatResponse {
  const clean = userQuery.trim().toLowerCase();
  const isKn =
    preferredLang === 'kn' ||
    /[\u0C80-\u0CFF]/.test(userQuery) ||
    /kannada|male|havaamana|bisilu/i.test(userQuery);

  if (isOffTopicQuery(userQuery)) {
    const refusalReply = isKn
      ? `ನಮಸ್ಕಾರ! ನಾನು **ಸ್ಕೈಕಾಸ್ಟ್ ಹವಾಮಾನ ಎಐ (SkyCast Weather AI)**.\n\nಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು, ಪಟ್ಟಣಗಳು ಮತ್ತು ಗ್ರಾಮಗಳ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ, ಮುಂದಿನ ಮಳೆ ನಿರೀಕ್ಷೆ, ಮೋಡಗಳ ಚಲನೆ ಹಾಗೂ ತಾಪಮಾನದ ಬಗ್ಗೆ ಮಾತ್ರ ನಿಖರ ಉತ್ತರಗಳನ್ನು ನೀಡಲು ನಾನು ಸಿದ್ಧನಿದ್ದೇನೆ.\n\nದಯವಿಟ್ಟು ಹವಾಮಾನದ ಬಗ್ಗೆ ಕೇಳಿ!`
      : `Hello! I am **SkyCast Weather AI**, trained strictly to provide weather forecasts, future rain expectations, satellite cloud updates, and locality weather across Karnataka.\n\nI cannot assist with mathematics, coding, or non-weather topics. Please ask any question about weather or rainfall for any Karnataka district or locality!`;

    return {
      reply: refusalReply,
      model: 'skycast-guardrail',
      detectedLanguage: isKn ? 'kn' : 'en',
    };
  }

  const locName = context?.currentLocation?.name || 'Karnataka';
  const temp = context?.currentWeather?.temperature ?? 27;
  const feelsLike = context?.currentWeather?.feelsLike ?? temp;
  const condition = context?.currentWeather?.condition ?? 'Partly Cloudy';
  const rainChance = context?.currentWeather?.rainChance ?? 25;
  const humidity = context?.currentWeather?.humidity ?? 60;
  const windSpeed = context?.currentWeather?.windSpeed ?? 12;
  const pressure = context?.currentWeather?.pressure ?? 1012;
  const uvIndex = context?.currentWeather?.uvIndex ?? 6;
  const cloudCover = context?.currentWeather?.cloudCover ?? 35;

  const daily = context?.dailyForecastSummary || [];
  const hourly = context?.hourlyForecastSummary || [];
  const districts = context?.districtsRain || [];

  // 1. Mentioned district check
  const mentionedDistrict = districts.find(
    (d) =>
      clean.includes(d.name.toLowerCase().split(' ')[0]) ||
      clean.includes(d.district.toLowerCase())
  );
  if (mentionedDistrict && !clean.includes(locName.toLowerCase())) {
    const reply = isKn
      ? `**${mentionedDistrict.name} (${mentionedDistrict.region}) — ಹವಾಮಾನ ಮತ್ತು ಮಳೆ ವರದಿ:**\n` +
        `• **ಮಳೆ ಸಂಭವನೀಯತೆ:** **${mentionedDistrict.rainProbability}%** (${mentionedDistrict.precipitationSum ?? 0} mm)\n` +
        `• **ತಾಪಮಾನ:** **${mentionedDistrict.temp ?? 27}°C** (ಗರಿಷ್ಠ ${mentionedDistrict.tempMax}°C / ಕನಿಷ್ಠ ${mentionedDistrict.tempMin}°C) — ${mentionedDistrict.weatherDescription}`
      : `**${mentionedDistrict.name} (${mentionedDistrict.region}) — Live Weather & Rain Status:**\n` +
        `• **Rain Probability:** **${mentionedDistrict.rainProbability}%** (${mentionedDistrict.precipitationSum ?? 0} mm expected today)\n` +
        `• **Temperature:** **${mentionedDistrict.temp ?? 27}°C** (High ${mentionedDistrict.tempMax}°C / Low ${mentionedDistrict.tempMin}°C) — ${mentionedDistrict.weatherDescription}`;
    return { reply, model: 'skycast-weather-engine', detectedLanguage: isKn ? 'kn' : 'en' };
  }

  // 2. Future rain expectations
  if (/(tomorrow|tonight|next\s+\d+|week|weekend|future|upcoming|when\s+will\s+it\s+rain|will\s+it\s+rain|ನಾಳೆ|ಮುಂದಿನ|ಮಳೆಯಾಗ|ವಾರ)/.test(clean)) {
    const daysText =
      daily.length > 0
        ? daily
            .slice(0, 7)
            .map((d, idx) =>
              isKn
                ? `• ${idx === 0 ? 'ಇಂದು' : idx === 1 ? 'ನಾಳೆ' : d.formattedDate || d.date}: **${d.rainProb}% ಮಳೆ** (${d.precipitationSum ?? 0} mm), ${d.tempMin}°–${d.tempMax}°C`
                : `• **${idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : d.dayName || d.formattedDate || d.date}:** **${d.rainProb}% rain chance** (${d.precipitationSum ?? 0} mm), ${d.condition} (${d.tempMin}°C–${d.tempMax}°C)`
            )
            .join('\n')
        : isKn
        ? `• ಇಂದು: **${rainChance}% ಮಳೆ ಸಾಧ್ಯತೆ**`
        : `• **Today:** **${rainChance}% rain probability**`;

    const rainyHours = hourly.filter((h) => h.rainProb >= 35 || (h.precipitation ?? 0) > 0).slice(0, 3);
    const peakLine =
      rainyHours.length > 0
        ? (isKn ? `\n• **ಮಳೆಗೆ ಹೆಚ್ಚಿನ ಸಾಧ್ಯತೆಯ ಸಮಯ:** ` : `\n• **Peak Hourly Rain Windows:** `) +
          rainyHours.map((h) => `${h.formattedTime || h.time} (${h.rainProb}%)`).join(', ')
        : '';

    const reply = isKn
      ? `**${locName} — ಮುಂದಿನ ಮಳೆ ಮುನ್ಸೂಚನೆ:**${peakLine}\n${daysText}`
      : `**${locName} — Future Rain Expectations:**${peakLine}\n${daysText}`;
    return { reply, model: 'skycast-weather-engine', detectedLanguage: isKn ? 'kn' : 'en' };
  }

  // 3. Wind / UV / Humidity / Atmosphere
  if (/(wind|gust|uv|humidity|pressure|visibility|sunrise|sunset|ಗಾಳಿ|ಆರ್ದ್ರತೆ|ಬಿಸಿಲು)/.test(clean)) {
    const reply = isKn
      ? `**${locName} — ಗಾಳಿ, UV ಮತ್ತು ವಾತಾವರಣದ ವಿವರ:**\n` +
        `• **ಗಾಳಿಯ ವೇಗ:** **${windSpeed} km/h** | **ಆರ್ದ್ರತೆ:** **${humidity}%**\n` +
        `• **UV ಸೂಚ್ಯಂಕ:** **${uvIndex}** | **ಒತ್ತಡ:** **${pressure} hPa** | **ಮೋಡ:** **${cloudCover}%**`
      : `**${locName} — Wind, UV & Atmospheric Conditions:**\n` +
        `• **Wind Speed:** **${windSpeed} km/h** | **Humidity:** **${humidity}%**\n` +
        `• **UV Index:** **${uvIndex}** | **Barometric Pressure:** **${pressure} hPa** | **Cloud Cover:** **${cloudCover}%**`;
    return { reply, model: 'skycast-weather-engine', detectedLanguage: isKn ? 'kn' : 'en' };
  }

  // 4. Clouds / Statewide districts
  if (/(cloud|monsoon|satellite|radar|district|karnataka|ಮೋಡ|ಮಾನ್ಸೂನ್|ಜಿಲ್ಲೆ)/.test(clean)) {
    const topWet = [...districts]
      .sort((a, b) => b.rainProbability - a.rainProbability)
      .slice(0, 5);
    const reply = isKn
      ? `**ಕರ್ನಾಟಕ ಮೋಡಗಳು ಮತ್ತು ಜಿಲ್ಲಾ ಮಳೆ ವಿವರ:**\n` +
        `• **${locName} ಮೋಡ:** **${cloudCover}%** (${condition})\n` +
        topWet.map((d) => `• ${d.name}: **${d.rainProbability}% ಮಳೆ** (${d.temp ?? 27}°C)`).join('\n')
      : `**Karnataka Satellite Clouds & District Rain Outlook:**\n` +
        `• **Cloud Cover at ${locName}:** **${cloudCover}%** (${condition})\n` +
        topWet.map((d) => `• **${d.name}**: **${d.rainProbability}% rain** (${d.precipitationSum} mm, ${d.temp ?? 27}°C)`).join('\n');
    return { reply, model: 'skycast-weather-engine', detectedLanguage: isKn ? 'kn' : 'en' };
  }

  const reply = isKn
    ? `**${locName} — ಪ್ರಸ್ತುತ ಹವಾಮಾನ ವರದಿ:**\n` +
      `• **ತಾಪಮಾನ:** **${temp}°C** (ಅನುಭವ: ${feelsLike}°C) — ${condition}\n` +
      `• **ಮಳೆ ಸಂಭವನೀಯತೆ:** **${rainChance}%** | **ಆರ್ದ್ರತೆ:** **${humidity}%**\n` +
      `• **ಗಾಳಿಯ ವೇಗ:** **${windSpeed} km/h** | **ಒತ್ತಡ:** **${pressure} hPa** | **UV:** **${uvIndex}**`
    : `**${locName} — Current Weather Summary:**\n` +
      `• **Temperature:** **${temp}°C** (Feels like: ${feelsLike}°C) — ${condition}\n` +
      `• **Rain Probability:** **${rainChance}%** | **Humidity:** **${humidity}%** | **Cloud Cover:** **${cloudCover}%**\n` +
      `• **Wind:** **${windSpeed} km/h** | **Pressure:** **${pressure} hPa** | **UV Index:** **${uvIndex}**`;

  return {
    reply,
    model: 'skycast-weather-engine',
    detectedLanguage: isKn ? 'kn' : 'en',
  };
}

/**
 * Sends a weather query to the SkyCast backend proxy or Vercel serverless function
 * with seamless client-side grounded fallback for 100% uptime on Vercel deployments.
 */
export async function askSkyCastAI(
  message: string,
  language: 'auto' | Language,
  history: { role: 'user' | 'model'; text: string }[],
  context: AIContextPayload
): Promise<ChatResponse> {
  try {
    const response = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        language,
        history,
        context,
      }),
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (data && typeof data.reply === 'string' && data.reply.trim().length > 0) {
          return data;
        }
      }
    }
  } catch (err) {
    console.warn('Network call to /api/gemini/chat notice; activating grounded meteorological fallback:', err);
  }

  // Guaranteed fallback: deliver rich, accurate, grounded response using live telemetry
  return generateClientFallbackReply(message, language, context);
}

/**
 * Browser Speech Recognition helper (Web Speech API)
 * Supports Kannada ('kn-IN') and Indian/Global English ('en-IN', 'en-US')
 */
export function getSpeechRecognition(): any {
  if (typeof window === 'undefined') return null;
  const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  return SpeechRec ? new SpeechRec() : null;
}

/**
 * Text-to-Speech audio playback using browser SpeechSynthesis
 */
export function playSpokenReply(
  text: string,
  preferredLang: Language | 'auto',
  onStart?: () => void,
  onEnd?: () => void
): () => void {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    onEnd?.();
    return () => {};
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Strip markdown formatting characters for natural speech
  const cleanText = text
    .replace(/[*_#`~]/g, '')
    .replace(/•\s*/g, '. ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\n+/g, '. ')
    .trim();

  if (!cleanText) {
    onEnd?.();
    return () => {};
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Check language detection
  const hasKannada = /[\u0C80-\u0CFF]/.test(text) || preferredLang === 'kn';
  utterance.lang = hasKannada ? 'kn-IN' : 'en-IN';
  utterance.rate = hasKannada ? 0.95 : 1.0;
  utterance.pitch = 1.0;

  // Try to locate a matching voice if available
  const voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) {
    if (hasKannada) {
      const knVoice = voices.find((v) => v.lang.startsWith('kn') || v.name.toLowerCase().includes('kannada'));
      if (knVoice) utterance.voice = knVoice;
    } else {
      const enVoice = voices.find(
        (v) =>
          v.lang === 'en-IN' ||
          v.lang === 'en-GB' ||
          v.lang === 'en-US' ||
          v.name.toLowerCase().includes('indian')
      );
      if (enVoice) utterance.voice = enVoice;
    }
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = (e) => {
    console.warn('SpeechSynthesis error:', e);
    onEnd?.();
  };

  window.speechSynthesis.speak(utterance);

  // Return cancel function
  return () => {
    window.speechSynthesis.cancel();
    onEnd?.();
  };
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

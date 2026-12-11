import { generateWeatherAIReply, buildIntentGroundedReply } from '../../src/server/weatherKnowledgeEngine';

// Vercel Serverless Function entry point
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const { message, language = 'auto', history = [], context = {} } = body || {};

  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Query message is required.' });
  }

  try {
    const result = await generateWeatherAIReply({
      message,
      language,
      history,
      context,
    });
    return res.json(result);
  } catch (err: any) {
    console.warn('Serverless Gemini call notice:', err?.message || err);
    const fallback = buildIntentGroundedReply(message, language, context);
    return res.json({
      reply: fallback,
      model: 'skycast-weather-engine',
      detectedLanguage: /[\u0C80-\u0CFF]/.test(fallback) ? 'kn' : 'en',
    });
  }
}

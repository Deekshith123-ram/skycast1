import { IncomingMessage, ServerResponse } from 'http';
import { generateWeatherAIReply, buildIntentGroundedReply } from './weatherKnowledgeEngine';

export async function handleGeminiChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
  });

  req.on('end', async () => {
    let parsed: any = {};
    try {
      parsed = JSON.parse(body || '{}');
      const { message, language = 'auto', history = [], context = {} } = parsed;

      if (!message || typeof message !== 'string') {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Query message is required.' }));
        return;
      }

      const result = await generateWeatherAIReply({
        message,
        language,
        history,
        context,
      });

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result));
    } catch (err: any) {
      console.error('Server error handling Gemini chat:', err);
      const fallback = buildIntentGroundedReply(
        parsed?.message || '',
        parsed?.language || 'auto',
        parsed?.context || {}
      );
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          reply: fallback,
          model: 'skycast-weather-engine',
          detectedLanguage: /[\u0C80-\u0CFF]/.test(fallback) ? 'kn' : 'en',
          errorNotice: err?.message || 'Error occurred',
        })
      );
    }
  });
}


import { GoogleGenAI } from '@google/genai';
import { env } from './env.js';

let cachedClient = null;

export function getGeminiClient() {
  if (!env.geminiApiKey || env.geminiApiKey === 'YOUR_GEMINI_API_KEY') {
    const error = new Error(
      'Gemini API key is not configured on the server.'
    );
    error.statusCode = 503;
    error.code = 'GEMINI_NOT_CONFIGURED';
    throw error;
  }

  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
    });
  }

  return cachedClient;
}

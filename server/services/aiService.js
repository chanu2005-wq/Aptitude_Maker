// Optional AI integration via LLM API (Neon AI Gateway or OpenAI-compatible).
// Always clearly mark AI-generated content vs imported source content.

const axios = require('axios');
const config = require('../config/config');

const aiClient = axios.create({
  baseURL: config.aiBaseUrl || undefined,
  timeout: 30000,
  headers: config.aiApiKey ? { Authorization: `Bearer ${config.aiApiKey}` } : {},
});

const isConfigured = Boolean(config.aiBaseUrl && config.aiApiKey);

/**
 * Request a completion from the LLM.
 * Returns { success, data, error }
 */
const generateCompletion = async ({ systemPrompt, userPrompt, temperature = 0.3 }) => {
  if (!isConfigured) {
    return {
      success: false,
      error: 'AI service not configured (set AI_BASE_URL and AI_API_KEY)',
    };
  }
  try {
    const response = await aiClient.post(
      '/chat/completions',
      {
        model: config.aiModel || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature,
      }
    );
    return { success: true, data: response.data };
  } catch (err) {
    return {
      success: false,
      error: err.response ? err.response.data : err.message,
    };
  }
};

/**
 * Explain a mathematical solution step by step.
 * Never invent facts; if uncertain, say so.
 */
const explainSolution = async ({ questionText, correctAnswer, topic }) => {
  const systemPrompt = `You are an aptitude math tutor. Explain step by step. 
Distinguish between imported source questions and AI-generated ones.
If the source information is insufficient, say so clearly. Do not invent answers.
Return a concise step-by-step mathematical solution.`;
  const userPrompt = `Topic: ${topic}\nQuestion: ${questionText}\nCorrect answer: ${correctAnswer}\nProvide a step-by-step solution.`;
  return generateCompletion({ systemPrompt, userPrompt });
};

module.exports = { aiClient, isConfigured, generateCompletion, explainSolution };

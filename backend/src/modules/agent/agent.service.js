// DEMO ONLY: Q&A agent that answers questions about the project,
// grounded in the notes in ./knowledge/*.md.
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config/index.js';
import { HttpError } from '../../utils/httpError.js';
import { buildSystemPrompt } from './knowledge/index.js';

let client;
// Created on first use. Reads ANTHROPIC_API_KEY from the environment.
const getClient = () => (client ??= new Anthropic());

// Built once and kept byte-identical between requests, so prompt caching can reuse it.
const systemPrompt = buildSystemPrompt();

const REFUSAL_REPLY = "Sorry, I can't help with that one. Ask me anything about the project.";

export async function askAgent(messages) {
  let response;
  try {
    response = await getClient().beta.messages.create({
      model: config.agent.model,
      max_tokens: 16000,
      output_config: { effort: config.agent.effort },
      system: systemPrompt,
      cache_control: { type: 'ephemeral' },
      // If the model declines a request, the API retries it on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages,
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      throw new HttpError(429, 'The assistant is busy. Try again in a moment.');
    }
    if (err instanceof Anthropic.APIError) {
      console.error('[agent] Claude API error', err.status, err.message);
      throw new HttpError(502, 'The assistant is unavailable right now.');
    }
    throw err;
  }

  if (response.stop_reason === 'refusal') return REFUSAL_REPLY;

  return response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n')
    .trim();
}

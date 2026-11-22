// DEMO ONLY
import { badRequest } from '../../utils/httpError.js';
import { askAgent } from './agent.service.js';

const MAX_MESSAGES = 20; // only the most recent turns are sent
const MAX_CHARS = 2000; // per message

// POST /api/agent/chat  { messages: [{ role: 'user' | 'assistant', content: string }] }  ->  { reply }
export async function chat(req, res) {
  const messages = cleanMessages(req.body?.messages);
  const reply = await askAgent(messages);
  res.json({ reply });
}

function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw badRequest('messages must be a non-empty array');
  }

  const recent = messages.slice(-MAX_MESSAGES);
  for (const m of recent) {
    if (!['user', 'assistant'].includes(m?.role) || typeof m.content !== 'string' || !m.content.trim()) {
      throw badRequest('each message needs role "user" or "assistant" and non-empty text content');
    }
    if (m.content.length > MAX_CHARS) {
      throw badRequest(`messages are limited to ${MAX_CHARS} characters`);
    }
  }

  // The conversation must start with the user and end with the user's question.
  while (recent.length && recent[0].role !== 'user') recent.shift();
  if (recent.at(-1)?.role !== 'user') throw badRequest('the last message must come from the user');

  return recent.map(({ role, content }) => ({ role, content }));
}

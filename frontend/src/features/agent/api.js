// DEMO ONLY
import { api } from '../../lib/api.js';

// Public endpoint, no sign-in needed. messages: [{ role: 'user' | 'assistant', content }]
export const agentApi = {
  chat: (messages) => api.post('/agent/chat', { messages }, { auth: false }),
};

// DEMO ONLY
import { useCallback, useState } from 'react';
import { agentApi } from '../api.js';

export function useAgentChat() {
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const send = useCallback(
    async (text) => {
      const content = text.trim();
      if (!content || sending) return;

      const next = [...messages, { role: 'user', content }];
      setMessages(next);
      setSending(true);
      setError(null);

      try {
        const { reply } = await agentApi.chat(next);
        setMessages([...next, { role: 'assistant', content: reply }]);
      } catch (err) {
        setError(err);
      } finally {
        setSending(false);
      }
    },
    [messages, sending],
  );

  return { messages, sending, error, send, reset: () => setMessages([]) };
}

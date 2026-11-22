// DEMO ONLY: floating "Ask about the project" chat.
// Loaded lazily from AppLayout, and only when VITE_FEATURE_AI_AGENT=true.
import { useState } from 'react';
import { appConfig } from '../../../config/app.config.js';
import { useAgentChat } from '../hooks/useAgentChat.js';
import './AgentChat.css';

export default function AgentChat() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const { messages, sending, error, send } = useAgentChat();

  const onSubmit = (event) => {
    event.preventDefault();
    send(draft);
    setDraft('');
  };

  if (!open) {
    return (
      <button type="button" className="agent-chat-toggle" onClick={() => setOpen(true)}>
        Ask about {appConfig.name}
      </button>
    );
  }

  return (
    <aside className="agent-chat" aria-label={`Ask about ${appConfig.name}`}>
      <header className="agent-chat-header">
        <strong>Ask about {appConfig.name}</strong>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
      </header>

      <ol className="agent-chat-messages">
        {messages.map((m, i) => (
          <li key={i} className={`agent-chat-msg agent-chat-msg--${m.role}`}>{m.content}</li>
        ))}
        {sending && <li className="agent-chat-msg agent-chat-msg--assistant">...</li>}
        {error && <li className="agent-chat-error">{error.message}</li>}
      </ol>

      <form className="agent-chat-form" onSubmit={onSubmit}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a question"
          maxLength={2000}
        />
        <button type="submit" disabled={sending || !draft.trim()}>Send</button>
      </form>
    </aside>
  );
}

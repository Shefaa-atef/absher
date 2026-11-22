import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

// DEMO ONLY: AI agent chat widget.
// The check reads import.meta.env directly (not appConfig) so Vite can drop
// the agent code from publish builds entirely.
const AgentChat =
  import.meta.env.VITE_FEATURE_AI_AGENT === 'true'
    ? lazy(() => import('../../features/agent/components/AgentChat.jsx'))
    : null;

export default function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>

      {/* DEMO ONLY */}
      {AgentChat && (
        <Suspense fallback={null}>
          <AgentChat />
        </Suspense>
      )}
    </div>
  );
}

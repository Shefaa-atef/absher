import { useSyncExternalStore } from 'react';

// Things kept on this device only, in both data modes: saved bills and the anonymous reporter id.
// Visitors don't need an account to save or report.
const KEY = 'absher:device:v1';
const listeners = new Set();

function randomId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function read() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (parsed?.clientId) return { saved: [], reported: [], reportLog: [], ...parsed };
  } catch {
    // Storage blocked or corrupted: fall through to a fresh state.
  }
  return { clientId: randomId(), saved: [], reported: [], reportLog: [] };
}

let state = read();

function write(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: keep working in memory.
  }
  listeners.forEach((listener) => listener());
}

export const device = {
  get: () => state,
  clientId: () => state.clientId,
  isSaved: (billId) => state.saved.includes(billId),
  // Returns true when the bill is now saved.
  toggleSaved(billId) {
    const saved = state.saved.includes(billId);
    write({ ...state, saved: saved ? state.saved.filter((id) => id !== billId) : [billId, ...state.saved] });
    return !saved;
  },
  removeSaved(billId) {
    write({ ...state, saved: state.saved.filter((id) => id !== billId) });
  },
  hasReported: (billId, type) => state.reported.includes(`${billId}:${type}`),
  recordReport(billId, type, windowMs) {
    const recent = state.reportLog.filter((time) => Date.now() - time < windowMs);
    write({ ...state, reported: [...state.reported, `${billId}:${type}`], reportLog: [...recent, Date.now()] });
  },
  recentReports: (windowMs) => state.reportLog.filter((time) => Date.now() - time < windowMs).length,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useSavedBills() {
  return useSyncExternalStore(device.subscribe, () => state.saved);
}

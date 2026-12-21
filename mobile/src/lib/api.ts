/**
 * Typed API client. One place for base URL, auth header and error handling.
 * Screens never call fetch() directly — they use the hooks in lib/queries.ts.
 */
import type { AgentInfo, AgentRun, Briefing, CalendarEvent, ChatAction, ChatMessage, EmailSummary, Note, Preferences, User } from './types';
import { tokenStorage } from './storage';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn);

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenStorage.get();
  const res = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401) onUnauthorized?.();
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  return body as T;
}

const json = (method: string, data?: unknown): RequestInit => ({ method, body: data === undefined ? undefined : JSON.stringify(data) });

export const api = {
  // auth
  config: () => request<{ googleEnabled: boolean }>('/auth/config'),
  demo: (timezone: string) => request<{ token: string; user: User }>('/auth/demo', json('POST', { timezone })),
  googleAuthUrl: (redirect: string, tz: string) =>
    `${API_URL}/api/auth/google?redirect=${encodeURIComponent(redirect)}&tz=${encodeURIComponent(tz)}`,

  // profile
  me: () => request<{ user: User }>('/me'),
  updateMe: (patch: { timezone?: string; preferences?: Partial<Preferences> }) => request<{ user: User }>('/me', json('PATCH', patch)),
  registerDevice: (token: string, platform: string) => request<void>('/devices', json('POST', { token, platform })),

  // assistant
  chat: (prompt: string) => request<{ reply: string; agents: string[]; actions: ChatAction[] }>('/chat', json('POST', { prompt })),
  chatHistory: () => request<{ messages: ChatMessage[] }>('/chat/history'),
  clearChat: () => request<void>('/chat/history', json('DELETE')),
  briefing: (refresh = false) => request<{ briefing: Briefing }>(`/briefing${refresh ? '?refresh=1' : ''}`),

  // google
  inbox: () => request<{ items: EmailSummary[]; unread: number }>('/inbox'),
  reply: (input: { to: string; subject: string; body: string; threadId?: string; send: boolean }) =>
    request<{ status: 'sent' | 'drafted'; id: string }>('/inbox/reply', json('POST', input)),
  calendar: (dayOffset = 0, days = 1) => request<{ events: CalendarEvent[] }>(`/calendar?day_offset=${dayOffset}&days=${days}`),

  // agents & notes
  agents: () => request<{ agents: AgentInfo[]; runs: AgentRun[] }>('/agents'),
  notes: () => request<{ notes: Note[] }>('/notes'),
  createNote: (title: string, body: string) => request<{ note: Note }>('/notes', json('POST', { title, body })),
  deleteNote: (id: string) => request<void>(`/notes/${id}`, json('DELETE')),
  exportNote: (id: string) => request<{ url: string }>(`/notes/${id}/export`, json('POST')),
};

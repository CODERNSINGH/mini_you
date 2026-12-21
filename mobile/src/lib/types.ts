/** API response types — mirror the backend's JSON. */
import type { Category } from '@/theme/tokens';

export interface Preferences {
  briefingHour: number;
  reminderMinutes: number;
  emailAlerts: boolean;
  importantOnly: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  timezone: string;
  is_demo: boolean;
  preferences: Preferences;
}

export interface Briefing {
  greeting: string;
  headline: string;
  focus: string[];
  meetingsNote: string;
  inboxNote: string;
  date: string;
  stats: { meetings: number; urgent: number; unread: number };
}

export interface EmailSummary {
  id: string;
  gmail_message_id: string;
  thread_id: string | null;
  from_name: string | null;
  from_email: string | null;
  subject: string | null;
  summary: string;
  category: Category;
  priority: number;
  suggested_reply: string | null;
  received_at: string;
  unread: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  meetLink?: string;
  attendees: string[];
  description?: string;
}

export interface ChatAction {
  type: 'meeting' | 'doc' | 'sheet' | 'draft' | 'sent' | 'note';
  label: string;
  url?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agents: string[];
  actions?: ChatAction[];
  created_at: string;
}

export interface AgentInfo {
  id: string;
  name: string;
  description: string;
  tools: string[];
  runs: number;
  lastRun: string | null;
}

export interface AgentRun {
  id: string;
  agent: string;
  trigger: 'chat' | 'email' | 'cron';
  status: 'ok' | 'error';
  summary: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  google_doc_id: string | null;
  updated_at: string;
}

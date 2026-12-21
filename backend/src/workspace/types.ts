/**
 * The Workspace interface is the single seam between MiniU's agents and Google.
 * Agents never import `googleapis` directly — they talk to this interface.
 *
 *   LiveWorkspace  → real Google APIs (Gmail, Calendar, Meet, Drive, Docs, Sheets)
 *   DemoWorkspace  → realistic in-memory data, so the app is explorable without OAuth
 */

export interface EmailMessage {
  id: string;
  threadId: string;
  from: string;
  fromEmail: string;
  to: string;
  subject: string;
  snippet: string;
  body: string;
  date: string; // ISO
  unread: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string; // ISO
  location?: string;
  meetLink?: string;
  attendees: string[];
  description?: string;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webViewLink?: string;
}

export interface NewEvent {
  title: string;
  start: string;
  end: string;
  attendees?: string[];
  description?: string;
  withMeet?: boolean;
}

export interface Workspace {
  readonly isDemo: boolean;
  mail: {
    listRecent(max?: number): Promise<EmailMessage[]>;
    get(id: string): Promise<EmailMessage | null>;
    search(query: string, max?: number): Promise<EmailMessage[]>;
    send(input: { to: string; subject: string; body: string; threadId?: string }): Promise<{ id: string }>;
    draft(input: { to: string; subject: string; body: string; threadId?: string }): Promise<{ id: string }>;
  };
  calendar: {
    list(fromISO: string, toISO: string): Promise<CalendarEvent[]>;
    create(event: NewEvent): Promise<CalendarEvent>;
  };
  drive: {
    search(query: string, max?: number): Promise<DriveFile[]>;
  };
  docs: {
    create(title: string, body: string): Promise<{ id: string; url: string }>;
  };
  sheets: {
    create(title: string, rows: string[][]): Promise<{ id: string; url: string }>;
    append(spreadsheetId: string, rows: string[][]): Promise<{ updatedRows: number }>;
  };
}

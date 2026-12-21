/**
 * LiveWorkspace — the real Google implementation of the Workspace interface.
 * Covers Gmail, Calendar (+ Meet links), Drive, Docs and Sheets.
 */
import { google, gmail_v1 } from 'googleapis';
import type { OAuth2Client } from 'google-auth-library';
import type { CalendarEvent, EmailMessage, NewEvent, Workspace } from './types.js';

// ── Gmail parsing helpers ───────────────────────────────────────────────────

const header = (msg: gmail_v1.Schema$Message, name: string) =>
  msg.payload?.headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

const decode = (data?: string | null) => (data ? Buffer.from(data, 'base64url').toString('utf8') : '');

const stripHtml = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** Walks the MIME tree and prefers text/plain, falling back to stripped HTML. */
function extractBody(part?: gmail_v1.Schema$MessagePart): string {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body?.data) return decode(part.body.data);
  const parts = part.parts ?? [];
  for (const p of parts) {
    const text = extractBody(p);
    if (text && p.mimeType === 'text/plain') return text;
  }
  for (const p of parts) {
    const text = extractBody(p);
    if (text) return text;
  }
  if (part.mimeType === 'text/html' && part.body?.data) return stripHtml(decode(part.body.data));
  return '';
}

function parseFrom(raw: string) {
  const match = raw.match(/^\s*"?([^"<]*)"?\s*<([^>]+)>/);
  return match ? { name: match[1].trim() || match[2], email: match[2] } : { name: raw, email: raw };
}

function toEmail(msg: gmail_v1.Schema$Message): EmailMessage {
  const from = parseFrom(header(msg, 'From'));
  return {
    id: msg.id!,
    threadId: msg.threadId!,
    from: from.name,
    fromEmail: from.email,
    to: header(msg, 'To'),
    subject: header(msg, 'Subject') || '(no subject)',
    snippet: msg.snippet ?? '',
    body: extractBody(msg.payload).slice(0, 8000), // keep LLM prompts bounded
    date: new Date(Number(msg.internalDate ?? Date.now())).toISOString(),
    unread: msg.labelIds?.includes('UNREAD') ?? false,
  };
}

function toRawMime(input: { to: string; subject: string; body: string }) {
  const mime = [
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    input.body,
  ].join('\r\n');
  return Buffer.from(mime).toString('base64url');
}

function toEvent(e: any): CalendarEvent {
  return {
    id: e.id,
    title: e.summary ?? '(untitled)',
    start: e.start?.dateTime ?? e.start?.date,
    end: e.end?.dateTime ?? e.end?.date,
    location: e.location ?? undefined,
    meetLink: e.hangoutLink ?? e.conferenceData?.entryPoints?.find((p: any) => p.entryPointType === 'video')?.uri,
    attendees: (e.attendees ?? []).map((a: any) => a.email),
    description: e.description ?? undefined,
  };
}

// ── Implementation ──────────────────────────────────────────────────────────

export function createLiveWorkspace(auth: OAuth2Client): Workspace {
  const gmail = google.gmail({ version: 'v1', auth });
  const calendar = google.calendar({ version: 'v3', auth });
  const drive = google.drive({ version: 'v3', auth });
  const docs = google.docs({ version: 'v1', auth });
  const sheets = google.sheets({ version: 'v4', auth });

  const getMessage = async (id: string) => {
    const { data } = await gmail.users.messages.get({ userId: 'me', id, format: 'full' });
    return toEmail(data);
  };

  const listByQuery = async (q: string | undefined, max: number) => {
    const { data } = await gmail.users.messages.list({ userId: 'me', q, maxResults: max });
    return Promise.all((data.messages ?? []).map((m) => getMessage(m.id!)));
  };

  return {
    isDemo: false,

    mail: {
      listRecent: (max = 15) => listByQuery('in:inbox', max),
      get: async (id) => getMessage(id).catch(() => null),
      search: (q, max = 10) => listByQuery(q, max),
      async send(input) {
        const { data } = await gmail.users.messages.send({
          userId: 'me',
          requestBody: { raw: toRawMime(input), threadId: input.threadId },
        });
        return { id: data.id! };
      },
      async draft(input) {
        const { data } = await gmail.users.drafts.create({
          userId: 'me',
          requestBody: { message: { raw: toRawMime(input), threadId: input.threadId } },
        });
        return { id: data.id! };
      },
    },

    calendar: {
      async list(fromISO, toISO) {
        const { data } = await calendar.events.list({
          calendarId: 'primary',
          timeMin: fromISO,
          timeMax: toISO,
          singleEvents: true,
          orderBy: 'startTime',
          maxResults: 50,
        });
        return (data.items ?? []).map(toEvent);
      },
      async create(event: NewEvent) {
        const { data } = await calendar.events.insert({
          calendarId: 'primary',
          conferenceDataVersion: event.withMeet ? 1 : 0,
          sendUpdates: 'all',
          requestBody: {
            summary: event.title,
            description: event.description,
            start: { dateTime: event.start },
            end: { dateTime: event.end },
            attendees: event.attendees?.map((email) => ({ email })),
            conferenceData: event.withMeet
              ? { createRequest: { requestId: `miniu-${Date.now()}`, conferenceSolutionKey: { type: 'hangoutsMeet' } } }
              : undefined,
          },
        });
        return toEvent(data);
      },
    },

    drive: {
      async search(q, max = 10) {
        const safe = q.replace(/'/g, "\\'");
        const { data } = await drive.files.list({
          q: `(name contains '${safe}' or fullText contains '${safe}') and trashed = false`,
          pageSize: max,
          orderBy: 'modifiedTime desc',
          fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
        });
        return (data.files ?? []).map((f) => ({
          id: f.id!,
          name: f.name!,
          mimeType: f.mimeType!,
          modifiedTime: f.modifiedTime!,
          webViewLink: f.webViewLink ?? undefined,
        }));
      },
    },

    docs: {
      async create(title, body) {
        const { data } = await docs.documents.create({ requestBody: { title } });
        const id = data.documentId!;
        if (body) {
          await docs.documents.batchUpdate({
            documentId: id,
            requestBody: { requests: [{ insertText: { location: { index: 1 }, text: body } }] },
          });
        }
        return { id, url: `https://docs.google.com/document/d/${id}/edit` };
      },
    },

    sheets: {
      async create(title, rows) {
        const { data } = await sheets.spreadsheets.create({ requestBody: { properties: { title } } });
        const id = data.spreadsheetId!;
        if (rows.length) {
          await sheets.spreadsheets.values.update({
            spreadsheetId: id,
            range: 'A1',
            valueInputOption: 'USER_ENTERED',
            requestBody: { values: rows },
          });
        }
        return { id, url: `https://docs.google.com/spreadsheets/d/${id}/edit` };
      },
      async append(spreadsheetId, rows) {
        const { data } = await sheets.spreadsheets.values.append({
          spreadsheetId,
          range: 'A1',
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: rows },
        });
        return { updatedRows: data.updates?.updatedRows ?? 0 };
      },
    },
  };
}

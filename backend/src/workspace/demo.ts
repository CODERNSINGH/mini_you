/**
 * DemoWorkspace — a believable, in-memory Google workspace.
 *
 * Why it exists: reviewers (and you, before setting up Google Cloud) can sign in with
 * "Try the demo" and exercise every agent end-to-end. The LLM calls are real (Groq);
 * only the Google data is simulated. All timestamps are relative to "now" so the demo
 * always looks like today.
 */
import { localDayRange } from '../lib/time.js';
import type { CalendarEvent, DriveFile, EmailMessage, Workspace } from './types.js';

/** ISO time for hour:minute on (today + dayOffset) in the user's timezone. */
const makeAt = (tz: string) => (dayOffset: number, hour: number, minute = 0) =>
  new Date(new Date(localDayRange(tz, dayOffset).from).getTime() + (hour * 60 + minute) * 60_000).toISOString();
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

function seedEmails(): EmailMessage[] {
  const mk = (id: string, from: string, fromEmail: string, subject: string, body: string, mins: number, unread = true) => ({
    id,
    threadId: `t-${id}`,
    from,
    fromEmail,
    to: 'you@miniu.app',
    subject,
    snippet: body.slice(0, 120),
    body,
    date: minutesAgo(mins),
    unread,
  });
  return [
    mk('m1', 'Priya Sharma', 'priya@northwind.io', 'Q1 roadmap review — need your input by 4pm',
      "Hi! Before today's 3:30 design review, could you add your notes on the onboarding flow to the Q1 roadmap doc? Specifically: (1) should we cut the 5-step tour to 3 steps, and (2) is the Android widget a Q1 or Q2 item? I need this by 4pm to send to leadership. Thanks — Priya", 12),
    mk('m2', 'Rahul Mehta', 'rahul@northwind.io', "Can we move tomorrow's 1:1 to Thursday?",
      "Hey, something came up with a customer escalation tomorrow. Could we push our 1:1 to Thursday, same time (11am)? If that doesn't work, Friday morning is also open for me.", 47),
    mk('m3', 'Arjun Kapoor', 'arjun@talentbridge.com', 'Offer letter — please sign by Friday',
      'Congratulations again! Attached is your offer letter. Please review and e-sign by Friday 5pm IST. Let me know if you have any questions about the compensation breakdown or joining date.', 95),
    mk('m4', 'Google Cloud', 'billing-noreply@google.com', 'Your December invoice is available',
      'Your invoice for billing account MiniU-Prod is now available. Amount due: $42.17. Payment will be charged automatically to the card on file on Dec 28.', 180, false),
    mk('m5', 'Meera Iyer', 'meera@northwind.io', 'Left 6 comments on "MiniU v2 — Home screen"',
      'Meera left 6 comments in Figma. Highlights: the briefing card needs more contrast in dark mode; swap the orb animation for something lighter on low-end Android; love the new agent chips.', 240, false),
    mk('m6', 'Product Hunt Daily', 'hello@producthunt.com', '🔥 Top 5 AI agents launching today',
      "Today's top launches: an AI that books your dentist, a voice agent for sales calls, and three new coding copilots. Plus: what makes an agent feel trustworthy?", 320, false),
    mk('m7', 'Stripe', 'notifications@stripe.com', 'A payout of ₹1,24,500 is on its way',
      'A payout of ₹1,24,500.00 INR to your HDFC account ending in 4421 is expected to arrive on Dec 23.', 600, false),
  ];
}

function seedEvents(tz: string): CalendarEvent[] {
  const at = makeAt(tz);
  return [
    { id: 'e1', title: 'Daily stand-up', start: at(0, 10), end: at(0, 10, 15), meetLink: 'https://meet.google.com/abc-defg-hij', attendees: ['priya@northwind.io', 'rahul@northwind.io', 'meera@northwind.io'] },
    { id: 'e2', title: 'Lunch with Rahul', start: at(0, 13), end: at(0, 14), location: 'Third Wave Coffee, Indiranagar', attendees: ['rahul@northwind.io'] },
    { id: 'e3', title: 'Design review — MiniU v2', start: at(0, 15, 30), end: at(0, 16, 15), meetLink: 'https://meet.google.com/xyz-uvwq-rst', attendees: ['meera@northwind.io', 'priya@northwind.io'], description: 'Walk through home, chat and agents screens.' },
    { id: 'e4', title: 'Gym', start: at(0, 19), end: at(0, 20), attendees: [] },
    { id: 'e5', title: '1:1 with Rahul', start: at(1, 11), end: at(1, 11, 30), meetLink: 'https://meet.google.com/lmn-opqr-stu', attendees: ['rahul@northwind.io'] },
    { id: 'e6', title: 'Investor update call', start: at(1, 16), end: at(1, 16, 45), meetLink: 'https://meet.google.com/inv-estr-upd', attendees: ['sam@seedfund.vc'] },
  ];
}

const seedFiles = (): DriveFile[] => [
  { id: 'f1', name: 'Q1 Roadmap', mimeType: 'application/vnd.google-apps.document', modifiedTime: minutesAgo(30), webViewLink: 'https://docs.google.com/document/d/demo-q1' },
  { id: 'f2', name: 'MiniU — Product Spec v2', mimeType: 'application/vnd.google-apps.document', modifiedTime: minutesAgo(1440) },
  { id: 'f3', name: 'User interviews — Dec', mimeType: 'application/vnd.google-apps.spreadsheet', modifiedTime: minutesAgo(2880) },
  { id: 'f4', name: 'Pitch deck v3', mimeType: 'application/vnd.google-apps.presentation', modifiedTime: minutesAgo(4320) },
  { id: 'f5', name: 'Offer letter — Northwind.pdf', mimeType: 'application/pdf', modifiedTime: minutesAgo(95) },
];

export function createDemoWorkspace(tz: string): Workspace {
  const emails = seedEmails();
  const events = seedEvents(tz);
  const files = seedFiles();
  const match = (text: string, q: string) =>
    q.toLowerCase().split(/\s+/).filter(Boolean).some((w) => text.toLowerCase().includes(w));

  /** Understands the Gmail operators the LLM commonly uses: is:unread, from:, subject:, plus free text. */
  const searchEmails = (q: string) => {
    let rest = q;
    const take = (re: RegExp) => {
      const m = rest.match(re);
      if (m) rest = rest.replace(m[0], ' ');
      return m?.[1]?.replace(/^"|"$/g, '').toLowerCase();
    };
    const unread = /\bis:unread\b/i.test(rest);
    rest = rest.replace(/\b(is|in|newer_than|older_than|label):\S+/gi, ' ');
    const from = take(/\bfrom:("[^"]+"|\S+)/i);
    const subject = take(/\bsubject:("[^"]+"|\S+)/i);
    const words = rest.replace(/\b(OR|AND)\b/g, ' ').trim();
    return emails.filter(
      (e) =>
        (!unread || e.unread) &&
        (!from || `${e.from} ${e.fromEmail}`.toLowerCase().includes(from)) &&
        (!subject || e.subject.toLowerCase().includes(subject)) &&
        (!words || match(`${e.from} ${e.fromEmail} ${e.subject} ${e.body}`, words)),
    );
  };
  let counter = 0;

  return {
    isDemo: true,
    mail: {
      listRecent: async (max = 15) => emails.slice(0, max),
      get: async (id) => emails.find((e) => e.id === id) ?? null,
      search: async (q, max = 10) => searchEmails(q).slice(0, max),
      send: async () => ({ id: `sent-${++counter}` }),
      draft: async () => ({ id: `draft-${++counter}` }),
    },
    calendar: {
      list: async (from, to) => events.filter((e) => e.start >= from && e.start <= to),
      async create(ev) {
        const created: CalendarEvent = {
          id: `e-new-${++counter}`,
          title: ev.title,
          start: ev.start,
          end: ev.end,
          attendees: ev.attendees ?? [],
          description: ev.description,
          meetLink: ev.withMeet ? `https://meet.google.com/new-${counter}` : undefined,
        };
        events.push(created);
        events.sort((a, b) => a.start.localeCompare(b.start));
        return created;
      },
    },
    drive: {
      search: async (q, max = 10) => files.filter((f) => match(f.name, q)).slice(0, max),
    },
    docs: {
      create: async () => ({ id: `doc-${++counter}`, url: 'https://docs.google.com/document/d/demo' }),
    },
    sheets: {
      create: async () => ({ id: `sheet-${++counter}`, url: 'https://docs.google.com/spreadsheets/d/demo' }),
      append: async (_id, rows) => ({ updatedRows: rows.length }),
    },
  };
}

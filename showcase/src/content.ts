/**
 * Everything the showcase says lives here, so the page components stay small.
 * Screenshots are in public/screens (copied from docs/screenshots).
 */
import type { MascotPose } from './Mascot';

export const REPO_URL = 'https://github.com/CODERNSINGH/mini_you';

export interface Screen {
  id: string;
  name: string;
  image: string;
  pose: MascotPose;
  headline: string;
  body: string;
  points: string[];
}

export const SCREENS: Screen[] = [
  {
    id: 'welcome',
    name: 'Welcome',
    image: '/screens/01-welcome.png',
    pose: 'wave',
    headline: 'Say hi to Mini',
    body: 'Sign in with Google, or try the live demo with sample data and real AI. No account needed.',
    points: [
      'Google OAuth runs on the backend, so the client secret never ships in the app',
      'Demo mode creates a fresh sample user, so anyone can try the whole app in seconds',
    ],
  },
  {
    id: 'home',
    name: 'Home',
    image: '/screens/02-home.png',
    pose: 'idle',
    headline: 'Your day, in one card',
    body: 'The daily briefing agent reads your calendar and inbox, then writes a headline, the numbers that matter, and your top three things to do.',
    points: [
      'A briefing is written each morning at your chosen hour and sent as a push notification',
      'The "Ask MiniU" bar and quick prompts keep everything one prompt away',
      '"Next up" shows the coming meeting with a one-tap Google Meet join',
    ],
  },
  {
    id: 'inbox',
    name: 'Inbox',
    image: '/screens/03-inbox.png',
    pose: 'mail',
    headline: 'Every email, already summarised',
    body: 'New mail is triaged by the LLM into Urgent, Needs reply, FYI or Newsletter, each with a one-line summary.',
    points: [
      'Gmail push (watch → Pub/Sub → webhook) means it reacts within seconds, not on a timer',
      'Urgent emails trigger a push notification with the summary, so you rarely need to open Gmail',
      'Filter chips let you jump to what needs you',
    ],
  },
  {
    id: 'email',
    name: 'Email + reply',
    image: '/screens/04-email.png',
    pose: 'mail',
    headline: 'Read less, reply faster',
    body: "Open an email to see Mini's summary and a suggested reply in your voice. Edit it, then save it as a Gmail draft or send it.",
    points: [
      'Nothing is ever sent without your tap: the AI drafts, you decide',
      'Replies stay in the same Gmail thread',
    ],
  },
  {
    id: 'ask',
    name: 'Ask MiniU',
    image: '/screens/06-ask-empty.png',
    pose: 'wave',
    headline: 'One prompt away',
    body: 'Ask for anything across Gmail, Calendar, Meet, Drive, Docs, Sheets and Keep-style notes. Starter prompts show what Mini can do.',
    points: ['Chat history is kept per user, so follow-up questions keep their context'],
  },
  {
    id: 'thinking',
    name: 'Mini is thinking',
    image: '/screens/07-ask-thinking.png',
    pose: 'think',
    headline: 'The agents get to work',
    body: 'The orchestrator (gpt-oss-120b on Groq) decides which mini agents to call, and runs independent tool calls in parallel.',
    points: [
      'If a model hits its rate limit, the call fails over to a backup model automatically',
      'Up to 8 tool steps per request, so multi-part jobs finish in one go',
    ],
  },
  {
    id: 'result',
    name: 'Ask: result',
    image: '/screens/08-ask-result.png',
    pose: 'celebrate',
    headline: 'Done, with receipts',
    body: '"Move Rahul\'s 1:1 to Thursday 11am and draft him a reply": the calendar agent finds the event and books the new slot with a Meet link, and the inbox agent saves the draft.',
    points: [
      'Action cards link straight to the event or draft that was created',
      'Agent chips show exactly which helpers did the work',
    ],
  },
  {
    id: 'calendar',
    name: 'Calendar',
    image: '/screens/05-calendar.png',
    pose: 'calendar',
    headline: 'A week at a glance',
    body: 'Swipe through the week, see every event with its Meet link and attendees, and join with one tap.',
    points: [
      'A push reminder before each meeting (10 minutes by default, adjustable), never sent twice',
      'Times are always in your own timezone',
    ],
  },
  {
    id: 'agents',
    name: 'Mini agents',
    image: '/screens/09-agents.png',
    pose: 'think',
    headline: "Mini's little team",
    body: 'Six specialists, each owning one part of your workspace, plus a live activity feed of what they did.',
    points: [
      'Inbox, Calendar, Drive, Docs & Sheets, Notes, and the Briefing background agent',
      'Every run is logged with its agent, action and timing',
    ],
  },
  {
    id: 'settings',
    name: 'Settings',
    image: '/screens/10-settings.png',
    pose: 'idle',
    headline: 'You stay in charge',
    body: 'Choose which notifications you want, when your briefing arrives, and which Google apps are connected.',
    points: ['Google tokens are encrypted at rest with AES-256-GCM'],
  },
  {
    id: 'notes',
    name: 'Notes',
    image: '/screens/11-notes.png',
    pose: 'think',
    headline: 'Remember this for me',
    body: 'Quick notes you can write yourself, or ask Mini to save ("remember to send the deck on Friday").',
    points: ['The notes agent reads them back whenever you ask'],
  },
];

export const FEATURES: { pose: MascotPose; title: string; text: string; color: string }[] = [
  { pose: 'mail', color: 'var(--blue)', title: 'Email → summary → ping', text: 'An email arrives, Mini summarises it and messages you. Urgent ones come as push notifications.' },
  { pose: 'calendar', color: 'var(--red)', title: 'Meetings, handled', text: 'Find a free slot, book it with a Google Meet link, and get a reminder before each one.' },
  { pose: 'idle', color: 'var(--yellow)', title: 'Daily briefing', text: 'Every morning: your meetings, what is urgent, and your top three things to do.' },
  { pose: 'think', color: 'var(--green)', title: 'Mini agents', text: 'Small specialists for Inbox, Calendar, Drive, Docs & Sheets and Notes, working together.' },
];

export const AGENTS = [
  { name: 'Inbox', color: 'var(--blue)', tools: 'list, search, read, draft, send' },
  { name: 'Calendar', color: 'var(--red)', tools: 'list events, find free slots, schedule with Meet' },
  { name: 'Drive', color: 'var(--green)', tools: 'search Drive files' },
  { name: 'Docs & Sheets', color: 'var(--pink)', tools: 'create docs, create and append to sheets' },
  { name: 'Notes', color: 'var(--yellow)', tools: 'save and list notes' },
  { name: 'Briefing', color: 'var(--orange)', tools: 'background agent: writes your morning briefing' },
];

export const FLOW = [
  { step: 'Email arrives', detail: 'Gmail watch publishes to Google Pub/Sub' },
  { step: 'Webhook', detail: 'Express checks the token, reads history.list' },
  { step: 'Triage', detail: 'gpt-oss-120b: category, summary, reply?' },
  { step: 'Saved', detail: 'Neon Postgres keeps the summary' },
  { step: 'Ping!', detail: 'Expo push lands on your phone' },
];

export const STACK = [
  { area: 'Mobile', items: ['React Native 0.88', 'Expo SDK 58', 'Expo Router', 'TanStack Query', 'react-native-svg', 'expo-notifications'] },
  { area: 'Backend', items: ['Node + Express 5', 'TypeScript', 'zod', 'node-cron', 'googleapis', 'expo-server-sdk'] },
  { area: 'AI', items: ['Groq', 'openai/gpt-oss-120b', 'tool calling', 'model failover'] },
  { area: 'Data & hosting', items: ['Neon Postgres', 'Render', 'EAS Build', 'Google Pub/Sub'] },
];

export const POSES: { pose: MascotPose; when: string }[] = [
  { pose: 'wave', when: 'Hello / Ask' },
  { pose: 'mail', when: 'Reading inbox' },
  { pose: 'calendar', when: 'Your schedule' },
  { pose: 'think', when: 'Agents working' },
  { pose: 'celebrate', when: 'Inbox zero' },
  { pose: 'sleep', when: 'A free day' },
];

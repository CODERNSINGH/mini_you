/** Notes agent — quick capture notes (Google Keep has no consumer API), exportable to Google Docs. */
import { createNote, listNotes } from '../db/notes.js';
import { obj, type MiniAgent } from './types.js';

export const notesAgent: MiniAgent = {
  id: 'notes',
  name: 'Notes',
  description: 'Captures and recalls quick notes, ideas and to-dos.',
  tools: [
    {
      name: 'save_note',
      description: 'Save a note for the user (ideas, to-dos, things to remember).',
      parameters: obj({ title: { type: 'string' }, body: { type: 'string' } }, ['title']),
      async run({ title, body = '' }, { user }) {
        const note = await createNote(user.id, title, body);
        return { status: 'saved', id: note?.id, title };
      },
    },
    {
      name: 'list_notes',
      description: "List the user's most recent notes.",
      parameters: obj({ max: { type: 'integer' } }),
      async run({ max = 10 }, { user }) {
        const notes = await listNotes(user.id, Math.min(max, 30));
        return notes.map((n) => ({ id: n.id, title: n.title, body: n.body.slice(0, 500), updated: n.updated_at }));
      },
    },
  ],
};

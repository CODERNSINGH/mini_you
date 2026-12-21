/** Docs agent — writes Google Docs and Google Sheets on the user's behalf. */
import { obj, type MiniAgent } from './types.js';

export const docsAgent: MiniAgent = {
  id: 'docs',
  name: 'Docs & Sheets',
  description: 'Creates Google Docs and Google Sheets, and appends rows to sheets.',
  tools: [
    {
      name: 'create_google_doc',
      description: 'Create a Google Doc with the given title and plain-text body.',
      parameters: obj({ title: { type: 'string' }, body: { type: 'string' } }, ['title', 'body']),
      run: ({ title, body }, { ws }) => ws.docs.create(title, body),
    },
    {
      name: 'create_google_sheet',
      description: 'Create a Google Sheet. rows is a 2D array; the first row should be headers.',
      parameters: obj(
        { title: { type: 'string' }, rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } } },
        ['title', 'rows'],
      ),
      run: ({ title, rows }, { ws }) => ws.sheets.create(title, rows),
    },
    {
      name: 'append_sheet_rows',
      description: 'Append rows to an existing Google Sheet by spreadsheet id.',
      parameters: obj(
        { spreadsheet_id: { type: 'string' }, rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } } },
        ['spreadsheet_id', 'rows'],
      ),
      run: ({ spreadsheet_id, rows }, { ws }) => ws.sheets.append(spreadsheet_id, rows),
    },
  ],
};

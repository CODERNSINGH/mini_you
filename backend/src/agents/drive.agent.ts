/** Drive agent — finds files across Google Drive. */
import { obj, type MiniAgent } from './types.js';

export const driveAgent: MiniAgent = {
  id: 'drive',
  name: 'Drive',
  description: 'Searches Google Drive for documents, sheets, decks and PDFs.',
  tools: [
    {
      name: 'search_drive',
      description: 'Search Google Drive by file name or content.',
      parameters: obj({ query: { type: 'string' }, max: { type: 'integer' } }, ['query']),
      run: ({ query, max = 8 }, { ws }) => ws.drive.search(query, Math.min(max, 20)),
    },
  ],
};

/** Notes repository. */
import { query, queryOne } from './pool.js';

export interface Note {
  id: string;
  title: string;
  body: string;
  google_doc_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export const listNotes = (userId: string, limit = 50) =>
  query<Note>('SELECT * FROM notes WHERE user_id = $1 ORDER BY updated_at DESC LIMIT $2', [userId, limit]);

export const createNote = (userId: string, title: string, body: string) =>
  queryOne<Note>('INSERT INTO notes (user_id, title, body) VALUES ($1, $2, $3) RETURNING *', [userId, title, body]);

export const updateNote = (userId: string, id: string, patch: { title?: string; body?: string; google_doc_id?: string }) =>
  queryOne<Note>(
    `UPDATE notes SET
       title = COALESCE($3, title), body = COALESCE($4, body), google_doc_id = COALESCE($5, google_doc_id), updated_at = now()
     WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, userId, patch.title ?? null, patch.body ?? null, patch.google_doc_id ?? null],
  );

export const deleteNote = (userId: string, id: string) =>
  query('DELETE FROM notes WHERE id = $1 AND user_id = $2', [id, userId]);

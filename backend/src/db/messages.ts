/** Chat history repository. */
import { query, queryOne } from './pool.js';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agents: string[];
  created_at: Date;
}

export const saveMessage = (userId: string, role: Message['role'], content: string, agents: string[] = []) =>
  queryOne<Message>('INSERT INTO messages (user_id, role, content, agents) VALUES ($1, $2, $3, $4) RETURNING *', [
    userId,
    role,
    content,
    agents,
  ]);

/** Most recent N messages, returned oldest → newest. */
export const recentMessages = async (userId: string, limit = 12) =>
  (await query<Message>('SELECT * FROM messages WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2', [userId, limit])).reverse();

export const clearMessages = (userId: string) => query('DELETE FROM messages WHERE user_id = $1', [userId]);

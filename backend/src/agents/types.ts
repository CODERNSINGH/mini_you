/**
 * Mini-agent contracts.
 *
 * MiniU is an orchestrator that "grows" mini agents. Each mini agent is a small,
 * focused capability module (Inbox, Calendar, Drive, Docs, Notes) that owns a set
 * of tools. The orchestrator LLM decides which tools — and therefore which agents —
 * to invoke for a given prompt. Adding a new agent = adding one file to /agents.
 */
import type { User } from '../db/users.js';
import type { Workspace } from '../workspace/index.js';

export interface AgentContext {
  user: User;
  ws: Workspace;
}

export interface Tool {
  name: string;
  description: string;
  /** JSON Schema for the arguments — passed straight to the LLM. */
  parameters: Record<string, unknown>;
  run(args: any, ctx: AgentContext): Promise<unknown>;
}

export type AgentId = 'inbox' | 'calendar' | 'drive' | 'docs' | 'notes';

export interface MiniAgent {
  id: AgentId;
  name: string;
  description: string;
  tools: Tool[];
}

/** Small helper so tool definitions stay compact and readable. */
export const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: 'object',
  properties,
  required,
});

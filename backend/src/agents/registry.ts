/**
 * The agent registry — the one place that knows which mini agents exist.
 * The orchestrator, the API and the mobile "Agents" screen all read from here.
 */
import type { ToolSpec } from '../llm/groq.js';
import { calendarAgent } from './calendar.agent.js';
import { docsAgent } from './docs.agent.js';
import { driveAgent } from './drive.agent.js';
import { inboxAgent } from './inbox.agent.js';
import { notesAgent } from './notes.agent.js';
import type { MiniAgent, Tool } from './types.js';

export const AGENTS: MiniAgent[] = [inboxAgent, calendarAgent, driveAgent, docsAgent, notesAgent];

/** tool name → { agent, tool } for O(1) dispatch. */
export const TOOL_INDEX = new Map<string, { agent: MiniAgent; tool: Tool }>(
  AGENTS.flatMap((agent) => agent.tools.map((tool) => [tool.name, { agent, tool }] as const)),
);

export const TOOL_SPECS: ToolSpec[] = AGENTS.flatMap((agent) =>
  agent.tools.map((tool) => ({
    type: 'function' as const,
    function: { name: tool.name, description: `[${agent.name} agent] ${tool.description}`, parameters: tool.parameters },
  })),
);

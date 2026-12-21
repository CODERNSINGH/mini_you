/** Records each mini-agent execution — gives the app a live "what is MiniU doing" feed. */
import { query } from './pool.js';

export interface AgentRun {
  id: string;
  agent: string;
  trigger: 'chat' | 'email' | 'cron';
  status: 'ok' | 'error';
  summary: string | null;
  duration_ms: number | null;
  created_at: Date;
}

export const recordAgentRun = (
  userId: string,
  run: { agent: string; trigger: AgentRun['trigger']; status: AgentRun['status']; summary?: string; durationMs?: number },
) =>
  query(
    'INSERT INTO agent_runs (user_id, agent, trigger, status, summary, duration_ms) VALUES ($1, $2, $3, $4, $5, $6)',
    [userId, run.agent, run.trigger, run.status, run.summary?.slice(0, 300) ?? null, run.durationMs ?? null],
  ).catch(() => undefined); // telemetry must never break the main flow

export const listAgentRuns = (userId: string, limit = 30) =>
  query<AgentRun>('SELECT * FROM agent_runs WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2', [userId, limit]);

export const agentRunStats = (userId: string) =>
  query<{ agent: string; runs: number; last_run: Date }>(
    `SELECT agent, COUNT(*)::int AS runs, MAX(created_at) AS last_run
     FROM agent_runs WHERE user_id = $1 GROUP BY agent`,
    [userId],
  );

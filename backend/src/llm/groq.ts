/**
 * Groq LLM client (model: openai/gpt-oss-120b).
 *
 * Three primitives everything else is built on:
 *   chat()          → plain completion
 *   chatJSON()      → completion parsed + validated against a zod schema
 *   runToolLoop()   → function-calling loop used by the agent orchestrator
 */
import Groq from 'groq-sdk';
import type { ChatCompletionCreateParamsNonStreaming } from 'groq-sdk/resources/chat/completions';
import type { z } from 'zod';
import { env } from '../config/env.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('llm');
export const groq = new Groq({ apiKey: env.GROQ_API_KEY, maxRetries: 1, timeout: 60_000 });

/**
 * Model failover. Groq's free tier caps each model's requests per day, so when the primary
 * (gpt-oss-120b) is rate-limited we transparently fall back to the next model and remember
 * the cool-down, instead of failing the user's request.
 */
const MODELS = [env.GROQ_MODEL, ...env.GROQ_FALLBACK_MODELS];
const coolingUntil = new Map<string, number>();

function parseRetryAfter(message: string) {
  const m = message.match(/try again in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/);
  if (!m) return 60_000;
  return ((Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0)) * 60 + Number(m[3] ?? 0)) * 1000;
}

type CompletionParams = Omit<ChatCompletionCreateParamsNonStreaming, 'model'>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function complete(params: CompletionParams) {
  let lastError: unknown;
  for (let round = 0; round < 4; round++) {
    const now = Date.now();
    const available = MODELS.filter((m) => (coolingUntil.get(m) ?? 0) <= now);
    if (!available.length) {
      // Every model is cooling. Short per-minute limits are worth waiting for; daily caps are not.
      const soonest = Math.min(...MODELS.map((m) => coolingUntil.get(m)!)) - now;
      if (soonest > 30_000) break;
      await sleep(soonest + 250);
      continue;
    }
    for (const model of available) {
      try {
        return await groq.chat.completions.create({ ...params, model, stream: false });
      } catch (err: any) {
        if (err?.status !== 429) throw err;
        lastError = err;
        const wait = parseRetryAfter(String(err?.message ?? ''));
        coolingUntil.set(model, Date.now() + wait);
        log.warn(`${model} rate-limited for ${Math.round(wait / 1000)}s — trying next option`);
      }
    }
  }
  throw lastError;
}

export type ChatMessage = Groq.Chat.ChatCompletionMessageParam;
export type ToolSpec = Groq.Chat.ChatCompletionTool;

interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
}

export async function chat(messages: ChatMessage[], opts: ChatOptions = {}) {
  const res = await complete({
    messages,
    temperature: opts.temperature ?? 0.4,
    max_completion_tokens: opts.maxTokens ?? 1024,
  });
  return res.choices[0]?.message?.content?.trim() ?? '';
}

/** Asks for JSON, validates it, and retries once with the validation error if the model slips. */
export async function chatJSON<T>(schema: z.ZodType<T>, system: string, user: string, opts: ChatOptions = {}): Promise<T> {
  const messages: ChatMessage[] = [
    { role: 'system', content: `${system}\n\nRespond with a single valid JSON object only.` },
    { role: 'user', content: user },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await complete({
      messages,
      temperature: opts.temperature ?? 0.2,
      max_completion_tokens: opts.maxTokens ?? 1024,
      response_format: { type: 'json_object' },
    });
    const raw = res.choices[0]?.message?.content ?? '{}';
    try {
      return schema.parse(JSON.parse(raw));
    } catch (err) {
      log.warn(`JSON validation failed (attempt ${attempt + 1})`);
      messages.push({ role: 'assistant', content: raw });
      messages.push({ role: 'user', content: `That JSON was invalid: ${String(err).slice(0, 400)}. Return corrected JSON only.` });
    }
  }
  throw new Error('LLM returned invalid JSON twice');
}

export interface ToolCallRecord {
  name: string;
  args: unknown;
  result: unknown;
}

/**
 * The agent loop: the model can call tools repeatedly until it produces a final answer.
 * `execute` is supplied by the caller, so this function knows nothing about Google.
 */
export async function runToolLoop(params: {
  messages: ChatMessage[];
  tools: ToolSpec[];
  execute: (name: string, args: any) => Promise<unknown>;
  maxSteps?: number;
}) {
  const { tools, execute, maxSteps = 8 } = params;
  const messages = [...params.messages];
  const calls: ToolCallRecord[] = [];

  for (let step = 0; step < maxSteps; step++) {
    const res = await complete({
      messages,
      tools,
      tool_choice: 'auto',
      temperature: 0.3,
      max_completion_tokens: 2048,
    });
    const msg = res.choices[0]?.message;
    if (!msg) break;
    log.debug(`step ${step}: finish=${res.choices[0]?.finish_reason} tools=${msg.tool_calls?.length ?? 0} content=${(msg.content ?? '').length} tokens=${res.usage?.completion_tokens}`);

    if (!msg.tool_calls?.length) {
      const reply = msg.content?.trim() ?? '';
      if (reply) return { reply, calls };
      // gpt-oss occasionally stops mid-task with an empty message — nudge it to finish.
      messages.push({ role: 'user', content: 'Continue: finish the task if anything is left, then reply to me with what you did.' });
      continue;
    }

    messages.push({ role: 'assistant', content: msg.content ?? '', tool_calls: msg.tool_calls });

    // Independent tool calls run in parallel.
    const results = await Promise.all(
      msg.tool_calls.map(async (tc) => {
        let args: any = {};
        try {
          args = JSON.parse(tc.function.arguments || '{}');
        } catch {
          /* model sent malformed args — tool receives {} and reports the error */
        }
        let result: unknown;
        try {
          result = await execute(tc.function.name, args);
        } catch (err: any) {
          log.warn(`Tool ${tc.function.name} failed: ${err?.message}`);
          result = { error: err?.message ?? 'Tool failed' };
        }
        calls.push({ name: tc.function.name, args, result });
        return { id: tc.id, result };
      }),
    );

    for (const r of results) {
      messages.push({ role: 'tool', tool_call_id: r.id, content: JSON.stringify(r.result).slice(0, 12_000) });
    }
  }

  // Ran out of steps: ask for a final answer without tools.
  const reply = await chat([...messages, { role: 'user', content: 'Summarise what you found and did so far.' }]);
  return { reply, calls };
}

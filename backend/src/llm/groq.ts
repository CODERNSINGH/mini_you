/**
 * Groq LLM client (model: openai/gpt-oss-120b).
 *
 * Three primitives everything else is built on:
 *   chat()          → plain completion
 *   chatJSON()      → completion parsed + validated against a zod schema
 *   runToolLoop()   → function-calling loop used by the agent orchestrator
 */
import Groq from 'groq-sdk';
import type { z } from 'zod';
import { env } from '../config/env.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('llm');
export const groq = new Groq({ apiKey: env.GROQ_API_KEY, maxRetries: 3, timeout: 60_000 });

export type ChatMessage = Groq.Chat.ChatCompletionMessageParam;
export type ToolSpec = Groq.Chat.ChatCompletionTool;

interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
}

export async function chat(messages: ChatMessage[], opts: ChatOptions = {}) {
  const res = await groq.chat.completions.create({
    model: env.GROQ_MODEL,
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
    const res = await groq.chat.completions.create({
      model: env.GROQ_MODEL,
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
  const { tools, execute, maxSteps = 6 } = params;
  const messages = [...params.messages];
  const calls: ToolCallRecord[] = [];

  for (let step = 0; step < maxSteps; step++) {
    const res = await groq.chat.completions.create({
      model: env.GROQ_MODEL,
      messages,
      tools,
      tool_choice: 'auto',
      temperature: 0.3,
      max_completion_tokens: 2048,
    });
    const msg = res.choices[0]?.message;
    if (!msg) break;

    if (!msg.tool_calls?.length) {
      return { reply: msg.content?.trim() ?? '', calls };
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

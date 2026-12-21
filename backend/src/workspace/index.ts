/** Resolves the right Workspace implementation for a user. */
import { createDemoWorkspace } from './demo.js';
import { createLiveWorkspace } from './live.js';
import { getUserAuthClient } from './oauth.js';
import type { Workspace } from './types.js';

export type { Workspace } from './types.js';
export * from './types.js';

// Demo workspaces are cached per user so events created in a session persist.
const demoCache = new Map<string, Workspace>();

export async function getWorkspace(user: { id: string; is_demo: boolean; timezone: string }): Promise<Workspace> {
  if (user.is_demo) {
    if (!demoCache.has(user.id)) demoCache.set(user.id, createDemoWorkspace(user.timezone));
    return demoCache.get(user.id)!;
  }
  return createLiveWorkspace(await getUserAuthClient(user.id));
}

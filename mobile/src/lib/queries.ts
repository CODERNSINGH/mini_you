/** React Query hooks — caching, background refresh and loading states for every screen. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';

export const keys = {
  briefing: ['briefing'] as const,
  inbox: ['inbox'] as const,
  calendar: (offset: number, days: number) => ['calendar', offset, days] as const,
  agents: ['agents'] as const,
  chat: ['chat'] as const,
  notes: ['notes'] as const,
};

export const useBriefing = () => useQuery({ queryKey: keys.briefing, queryFn: () => api.briefing().then((r) => r.briefing), staleTime: 10 * 60_000 });

export const useInbox = () => useQuery({ queryKey: keys.inbox, queryFn: api.inbox, staleTime: 60_000 });

export const useCalendar = (offset = 0, days = 1) =>
  useQuery({ queryKey: keys.calendar(offset, days), queryFn: () => api.calendar(offset, days).then((r) => r.events), staleTime: 60_000 });

export const useAgents = () => useQuery({ queryKey: keys.agents, queryFn: api.agents, refetchInterval: 30_000 });

export const useNotes = () => useQuery({ queryKey: keys.notes, queryFn: () => api.notes().then((r) => r.notes) });

export const useChatHistory = () => useQuery({ queryKey: keys.chat, queryFn: () => api.chatHistory().then((r) => r.messages) });

export function useRefreshBriefing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.briefing(true).then((r) => r.briefing),
    onSuccess: (b) => qc.setQueryData(keys.briefing, b),
  });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ title, body }: { title: string; body: string }) => api.createNote(title, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.notes }),
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: api.deleteNote, onSuccess: () => qc.invalidateQueries({ queryKey: keys.notes }) });
}

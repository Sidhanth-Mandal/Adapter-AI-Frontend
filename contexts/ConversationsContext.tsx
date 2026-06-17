'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { apiClient } from '@/lib/api';
import type { ConversationRecord } from '@/types';

export interface GroupedConversations {
  today: ConversationRecord[];
  yesterday: ConversationRecord[];
  past7Days: ConversationRecord[];
  older: ConversationRecord[];
}

function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return new Date(dateStr).toDateString() === new Date().toDateString();
}

function isYesterday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return new Date(dateStr).toDateString() === d.toDateString();
}

function isPast7Days(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const now = new Date();
  const diff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  return diff >= 2 && diff < 7;
}

interface ConversationsContextValue {
  conversations: ConversationRecord[];
  grouped: GroupedConversations;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  deleteConversation: (convId: string) => Promise<void>;
}

const ConversationsContext = createContext<ConversationsContextValue | null>(null);

export function ConversationsProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiClient.loadConversations();
      const sorted = [...data.conversations].sort((a, b) => {
        const aTime = a.last_message_at || a.created_at || '';
        const bTime = b.last_message_at || b.created_at || '';
        return bTime.localeCompare(aTime);
      });
      setConversations(sorted);
      setError(null);
    } catch {
      setError('Failed to load conversations');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const deleteConversation = useCallback(async (convId: string) => {
    await apiClient.deleteConversation(convId);
    setConversations(prev => prev.filter(c => c.conv_id !== convId));
  }, []);

  const grouped: GroupedConversations = {
    today: conversations.filter(c => isToday(c.last_message_at || c.created_at)),
    yesterday: conversations.filter(c => isYesterday(c.last_message_at || c.created_at)),
    past7Days: conversations.filter(c => isPast7Days(c.last_message_at || c.created_at)),
    older: conversations.filter(c => {
      const dateStr = c.last_message_at || c.created_at;
      if (!dateStr) return true;
      const diff = (new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24);
      return diff >= 7;
    }),
  };

  return (
    <ConversationsContext.Provider
      value={{ conversations, grouped, isLoading, error, refetch, deleteConversation }}
    >
      {children}
    </ConversationsContext.Provider>
  );
}

export function useConversations() {
  const ctx = useContext(ConversationsContext);
  if (!ctx) throw new Error('useConversations must be used inside ConversationsProvider');
  return ctx;
}

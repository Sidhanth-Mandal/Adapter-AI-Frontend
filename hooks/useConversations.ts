// Re-export from context so existing imports continue to work.
// The actual state and fetching live in ConversationsContext (shared across the layout).
export { useConversations } from '@/contexts/ConversationsContext';
export type { GroupedConversations } from '@/contexts/ConversationsContext';

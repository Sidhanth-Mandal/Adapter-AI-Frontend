'use client';

import { useEffect, useRef } from 'react';
import { MessageCircle } from 'lucide-react';
import { MessageBubble } from './MessageBubble';
import type { UIMessage } from '@/types';

interface Props {
  messages: UIMessage[];
  isNewConversation?: boolean;
}

export function ChatWindow({ messages, isNewConversation }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Re-scroll whenever new messages arrive OR when the streaming message grows
  const streamingContentLen = messages.reduce(
    (acc, m) => (m.isStreaming ? acc + m.content.length : acc),
    0,
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingContentLen]);


  const hasVisibleMessages = messages.length > 0;

  if (!hasVisibleMessages && !isNewConversation) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <MessageCircle
            size={40}
            className="mx-auto mb-3 opacity-30"
            style={{ color: 'var(--text-tertiary)' }}
          />
          <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            No messages yet. Say hello!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[720px] mx-auto px-6 py-4">
        {messages.map(message => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

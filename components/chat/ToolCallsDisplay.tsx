'use client';

import type { StreamToolCall } from '@/types';

const TOOL_META: Record<string, { emoji: string; label: string }> = {
  web_search:              { emoji: '🔍', label: 'Searching the web' },
  web_search_focused:      { emoji: '🔍', label: 'Searching' },
  fetch_page_content:      { emoji: '📄', label: 'Reading page' },
  call_custom_tool_subagent: { emoji: '⚙️', label: 'Running tool' },
  retrieve_from_documents: { emoji: '📎', label: 'Searching documents' },
};

function ToolPill({ toolCall }: { toolCall: StreamToolCall }) {
  const meta = TOOL_META[toolCall.tool] ?? {
    emoji: '🔧',
    label: toolCall.tool.replace(/_/g, ' '),
  };

  return (
    <div className="tool-pill">
      <span className="tool-pill-emoji">{meta.emoji}</span>
      <span className="tool-pill-label">{meta.label}</span>
      <span className="tool-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

interface Props {
  toolCalls: StreamToolCall[];
}

export function ToolCallsDisplay({ toolCalls }: Props) {
  if (toolCalls.length === 0) return null;

  return (
    <div className="tool-calls-strip">
      {toolCalls.map((tc, i) => (
        <ToolPill key={i} toolCall={tc} />
      ))}
    </div>
  );
}

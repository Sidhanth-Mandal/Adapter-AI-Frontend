'use client';

import { Sparkles } from 'lucide-react';

export function TypingIndicator() {
  return (
    <div className="flex gap-3 py-4 message-animate">
      {/* Matching the assistant avatar from MessageBubble */}
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{
          background: 'linear-gradient(135deg, var(--accent), #C084FC)',
          boxShadow: '0 2px 12px var(--accent-glow)',
        }}
      >
        <Sparkles size={14} color="#fff" />
      </div>
      <div className="flex items-center gap-1.5 py-2">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 rounded-full typing-dot"
            style={{
              background: 'linear-gradient(135deg, var(--accent), #C084FC)',
              animationDelay: `${i * 160}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

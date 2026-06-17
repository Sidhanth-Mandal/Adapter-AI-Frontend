'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

interface Props {
  isDone: boolean;
}

const STATUS_LINES = [
  'Analyzing your requirements…',
  'Generating behavior profile…',
  'Building custom tools…',
  'Running validation tests…',
];

export function TemplateBuildingStatus({ isDone }: Props) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (isDone) {
      setVisibleCount(STATUS_LINES.length);
      return;
    }

    const interval = setInterval(() => {
      setVisibleCount(prev => {
        if (prev < STATUS_LINES.length) return prev + 1;
        clearInterval(interval);
        return prev;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [isDone]);

  return (
    <div
      className="rounded-xl border p-5 mt-4 message-animate"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        {isDone ? (
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ backgroundColor: '#10B981' }}
          >
            <Check size={14} color="#fff" />
          </div>
        ) : (
          <Loader2 size={18} className="animate-spin" style={{ color: 'var(--accent)' }} />
        )}
        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {isDone ? 'Build complete' : 'Building your assistant…'}
        </span>
      </div>

      <div className="space-y-2">
        {STATUS_LINES.slice(0, visibleCount).map((line, i) => (
          <div
            key={i}
            className="flex items-center gap-2 text-sm status-line"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span style={{ color: 'var(--accent)' }}>✦</span>
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

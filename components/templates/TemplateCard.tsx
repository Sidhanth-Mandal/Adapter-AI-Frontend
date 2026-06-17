'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { templateColor, formatDate, truncate } from '@/lib/utils';
import type { TemplateRecord } from '@/types';

interface Props {
  template: TemplateRecord;
  onDelete: (templateId: string) => void;
}

export function TemplateCard({ template, onDelete }: Props) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const color = templateColor(template.name);

  const handleCardClick = () => {
    router.push(`/chat?template=${template.template_id}`);
  };

  return (
    <div
      className="relative group rounded-xl border p-5 cursor-pointer transition-all duration-200 hover:-translate-y-0.5"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border)',
        boxShadow: 'none',
      }}
      onClick={handleCardClick}
    >
      {/* Hover shadow */}
      <div
        className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}
      />

      {/* Three-dot menu */}
      <div
        className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={() => setMenuOpen(prev => !prev)}
          className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-tertiary)]"
          style={{ color: 'var(--text-tertiary)' }}
        >
          <MoreHorizontal size={15} />
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-8 w-36 rounded-lg shadow-lg border z-10 py-1"
            style={{
              backgroundColor: 'var(--bg-primary)',
              borderColor: 'var(--border)',
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen(false);
                onDelete(template.template_id);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-[var(--bg-tertiary)]"
              style={{ color: '#ef4444' }}
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold mb-3"
        style={{ backgroundColor: color }}
      >
        {template.name[0]?.toUpperCase() || 'T'}
      </div>

      <h3
        className="font-semibold text-sm leading-snug mb-2"
        style={{
          color: 'var(--text-primary)',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {template.name}
      </h3>

      <p
        className="text-xs leading-relaxed mb-4"
        style={{
          color: 'var(--text-secondary)',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {template.description || 'No description provided.'}
      </p>

      <div className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
        {formatDate(template.created_at)}
      </div>
    </div>
  );
}

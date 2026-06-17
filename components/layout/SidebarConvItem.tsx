'use client';

import { useRouter, useParams } from 'next/navigation';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { truncate, formatRelativeTime } from '@/lib/utils';
import type { ConversationRecord, TemplateRecord } from '@/types';

interface Props {
  conversation: ConversationRecord;
  templateMap: Map<string, TemplateRecord>;
  onDelete: (convId: string) => void;
}

export function SidebarConvItem({ conversation, templateMap, onDelete }: Props) {
  const router = useRouter();
  const params = useParams();
  const activeConvId = params?.convId as string | undefined;
  const isActive = activeConvId === conversation.conv_id;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const template = templateMap.get(conversation.template_id);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <div
      className="group relative flex items-center rounded-xl cursor-pointer transition-all duration-150 mx-1 mb-0.5"
      style={{
        backgroundColor: isActive ? 'var(--sidebar-item-active)' : 'transparent',
        borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        paddingLeft: isActive ? '10px' : '12px',
      }}
      onMouseEnter={e => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'var(--sidebar-item)';
      }}
      onMouseLeave={e => {
        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
      }}
      onClick={() => router.push(`/chat/${conversation.conv_id}`)}
    >
      <div className="flex-1 py-2 pr-8 min-w-0">
        <div
          className="text-sm font-medium truncate"
          style={{ color: isActive ? '#ffffff' : 'var(--sidebar-text)' }}
        >
          {conversation.title ? truncate(conversation.title, 30) : 'New conversation'}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {template && (
            <span className="text-xs truncate" style={{ color: 'var(--sidebar-text-muted)' }}>
              {truncate(template.name, 20)}
            </span>
          )}
          <span className="text-xs flex-shrink-0" style={{ color: 'var(--sidebar-text-muted)' }}>
            {formatRelativeTime(conversation.last_message_at || conversation.created_at)}
          </span>
        </div>
      </div>

      {/* Three-dot menu */}
      <div
        ref={menuRef}
        className="absolute right-1 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={() => setMenuOpen(prev => !prev)}
          className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          style={{
            color: 'var(--sidebar-text-muted)',
            backgroundColor: menuOpen ? 'var(--sidebar-item-hover)' : 'transparent',
          }}
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item-hover)')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = menuOpen ? 'var(--sidebar-item-hover)' : 'transparent')}
        >
          <MoreHorizontal size={14} />
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-8 w-36 rounded-xl shadow-2xl border z-50 py-1 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-primary)',
              borderColor: 'var(--border)',
            }}
          >
            <button
              onClick={() => {
                setMenuOpen(false);
                onDelete(conversation.conv_id);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors"
              style={{ color: '#f87171' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.08)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

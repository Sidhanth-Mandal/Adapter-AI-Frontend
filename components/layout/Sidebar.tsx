'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PenSquare, Plus, LayoutTemplate, LogOut, Zap } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { SidebarConvItem } from './SidebarConvItem';
import { useConversations } from '@/hooks/useConversations';
import { useTemplates } from '@/hooks/useTemplates';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useState, useEffect } from 'react';

function SectionLabel({ label }: { label: string }) {
  return (
    <div
      className="px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase mt-3 mb-0.5"
      style={{ color: 'var(--sidebar-text-muted)', letterSpacing: '0.12em' }}
    >
      {label}
    </div>
  );
}

function DeleteConfirmModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onCancel}>
      <div
        className="rounded-2xl border p-6 max-w-sm w-full mx-4 shadow-2xl"
        style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'linear-gradient(135deg, #ef444420, #ef444410)', border: '1px solid #ef444430' }}>
          <span className="text-lg">🗑️</span>
        </div>
        <h3 className="font-bold text-base mb-2" style={{ color: 'var(--text-primary)' }}>
          Delete conversation?
        </h3>
        <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
          This will permanently remove the conversation and all its messages.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded-xl border transition-colors hover:bg-[var(--bg-tertiary)]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded-xl font-semibold transition-all hover:opacity-90 active:scale-95"
            style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff' }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const router = useRouter();
  const { logout } = useAuth();
  const { close } = useSidebar();
  const { grouped, isLoading, deleteConversation } = useConversations();
  const { templates } = useTemplates();
  const [deletingConvId, setDeletingConvId] = useState<string | null>(null);

  const templateMap = new Map(templates.map(t => [t.template_id, t]));

  const handleDelete = (convId: string) => {
    setDeletingConvId(convId);
  };

  const confirmDelete = async () => {
    if (!deletingConvId) return;
    await deleteConversation(deletingConvId);
    setDeletingConvId(null);
  };

  const [username, setUsername] = useState('');
  useEffect(() => {
    setUsername(localStorage.getItem('adapterai_username') || 'User');
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const sections = [
    { label: 'Today', convs: grouped.today },
    { label: 'Yesterday', convs: grouped.yesterday },
    { label: 'Past 7 days', convs: grouped.past7Days },
    { label: 'Older', convs: grouped.older },
  ].filter(s => s.convs.length > 0);

  return (
    <>
      {deletingConvId && (
        <DeleteConfirmModal
          onConfirm={confirmDelete}
          onCancel={() => setDeletingConvId(null)}
        />
      )}

      <aside
        className="flex flex-col h-full"
        style={{ width: '260px', backgroundColor: 'var(--sidebar-bg)' }}
      >
        {/* Brand header */}
        <div className="px-4 pt-5 pb-3 flex-shrink-0">
          <Link
            href="/chat"
            className="flex items-center gap-3 mb-5 group"
            onClick={close}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 brand-glow transition-transform group-hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #6C63FF, #9B8FFF)' }}
            >
              <Zap size={18} color="#fff" fill="#fff" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight" style={{ color: '#ffffff' }}>
                AdapterAI
              </span>
              <div className="text-[10px] font-medium" style={{ color: 'var(--sidebar-text-muted)' }}>
                AI Assistant Platform
              </div>
            </div>
          </Link>

          {/* Action buttons */}
          <div className="space-y-1">
            <Link
              href="/chat"
              onClick={close}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-[1.01]"
              style={{
                backgroundColor: 'var(--sidebar-item)',
                color: 'var(--sidebar-text)',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item-hover)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item)')}
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(108,99,255,0.2)' }}>
                <PenSquare size={13} style={{ color: 'var(--accent)' }} />
              </div>
              New Chat
            </Link>

            <Link
              href="/templates/new"
              onClick={close}
              className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all hover:scale-[1.01]"
              style={{
                backgroundColor: 'var(--sidebar-item)',
                color: 'var(--sidebar-text)',
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item-hover)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item)')}
            >
              <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(192,132,252,0.2)' }}>
                <Plus size={13} style={{ color: '#C084FC' }} />
              </div>
              New Template
            </Link>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px mx-4" style={{ backgroundColor: 'var(--sidebar-border)' }} />

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto px-2 py-1 min-h-0">
          {isLoading ? (
            <div className="px-3 py-4 space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="rounded-xl overflow-hidden" style={{ height: '48px' }}>
                  <div
                    className="skeleton-pulse w-full h-full rounded-xl"
                    style={{ opacity: 1 - i * 0.15 }}
                  />
                </div>
              ))}
            </div>
          ) : sections.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                style={{ background: 'var(--sidebar-item)' }}>
                <PenSquare size={20} style={{ color: 'var(--sidebar-text-muted)' }} />
              </div>
              <p className="text-sm font-medium" style={{ color: 'var(--sidebar-text-muted)' }}>
                No conversations yet
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--sidebar-text-muted)', opacity: 0.6 }}>
                Start a new chat above
              </p>
            </div>
          ) : (
            sections.map(({ label, convs }) => (
              <div key={label}>
                <SectionLabel label={label} />
                {convs.map(conv => (
                  <SidebarConvItem
                    key={conv.conv_id}
                    conversation={conv}
                    templateMap={templateMap}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ))
          )}
        </div>

        {/* Divider */}
        <div className="h-px mx-4" style={{ backgroundColor: 'var(--sidebar-border)' }} />

        {/* Bottom section */}
        <div className="px-3 py-3 flex-shrink-0 space-y-1">
          <Link
            href="/templates"
            onClick={close}
            className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
            style={{
              backgroundColor: 'var(--sidebar-item)',
              color: 'var(--sidebar-text)',
            }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item-hover)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--sidebar-item)')}
          >
            <div className="w-6 h-6 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(34,211,238,0.15)' }}>
              <LayoutTemplate size={13} style={{ color: '#22D3EE' }} />
            </div>
            Templates
          </Link>

          {/* User footer */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl"
            style={{ backgroundColor: 'var(--sidebar-item)' }}>
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6C63FF, #C084FC)', color: '#fff' }}
            >
              {username[0]?.toUpperCase() || 'U'}
            </div>
            <span className="text-sm flex-1 truncate font-medium" style={{ color: 'var(--sidebar-text)' }}>
              {username}
            </span>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-all hover:bg-red-500/20"
              style={{ color: 'var(--sidebar-text-muted)' }}
              aria-label="Log out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

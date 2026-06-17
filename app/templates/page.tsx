'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, LayoutTemplate } from 'lucide-react';
import { TemplateCard } from '@/components/templates/TemplateCard';
import { useTemplates } from '@/hooks/useTemplates';

function DeleteModal({
  templateName,
  onConfirm,
  onCancel,
}: {
  templateName: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onCancel}>
      <div
        className="rounded-xl border p-6 max-w-sm w-full mx-4 shadow-xl"
        style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}
      >
        <h3 className="font-semibold text-base mb-2" style={{ color: 'var(--text-primary)' }}>
          Delete "{templateName}"?
        </h3>
        <p className="text-sm mb-5" style={{ color: 'var(--text-secondary)' }}>
          This will permanently delete the template. Conversations using it will remain but the template won't be available for new chats.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm rounded-lg border transition-colors hover:bg-[var(--bg-tertiary)]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm rounded-lg font-medium transition-colors"
            style={{ backgroundColor: '#ef4444', color: '#fff' }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TemplatesPage() {
  const router = useRouter();
  const { templates, isLoading, deleteTemplate } = useTemplates();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deletingTemplate = templates.find(t => t.template_id === deletingId);

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    await deleteTemplate(deletingId);
    setDeletingId(null);
  };

  return (
    <div
      className="h-full overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-primary)' }}
    >
      {deletingId && deletingTemplate && (
        <DeleteModal
          templateName={deletingTemplate.name}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingId(null)}
        />
      )}

      <div className="max-w-[960px] mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              Your Templates
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Custom AI assistants you've created
            </p>
          </div>
          <Link
            href="/templates/new"
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
          >
            <Plus size={15} />
            New Template
          </Link>
        </div>

        {/* Loading skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 skeleton-pulse">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div
                key={i}
                className="rounded-xl border p-5"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
              >
                <div className="w-8 h-8 rounded-lg mb-3" style={{ backgroundColor: 'var(--bg-tertiary)' }} />
                <div className="h-4 rounded mb-2" style={{ backgroundColor: 'var(--bg-tertiary)', width: '70%' }} />
                <div className="h-3 rounded mb-1" style={{ backgroundColor: 'var(--bg-tertiary)' }} />
                <div className="h-3 rounded mb-1" style={{ backgroundColor: 'var(--bg-tertiary)', width: '85%' }} />
                <div className="h-3 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', width: '50%' }} />
              </div>
            ))}
          </div>
        )}

        {/* Templates grid */}
        {!isLoading && templates.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map(template => (
              <TemplateCard
                key={template.template_id}
                template={template}
                onDelete={setDeletingId}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && templates.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
              style={{ backgroundColor: 'var(--bg-secondary)' }}
            >
              <LayoutTemplate size={24} style={{ color: 'var(--text-tertiary)' }} />
            </div>
            <h3 className="font-semibold text-base mb-2" style={{ color: 'var(--text-primary)' }}>
              No templates yet
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
              Create your first assistant to get started.
            </p>
            <Link
              href="/templates/new"
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
            >
              <Plus size={15} />
              Create your first assistant →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

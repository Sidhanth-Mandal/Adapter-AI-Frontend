'use client';

import Link from 'next/link';
import { Check, Zap, X } from 'lucide-react';
import { templateColor, truncate } from '@/lib/utils';
import type { TemplateRecord } from '@/types';
import { useState, useEffect, useRef } from 'react';

interface Props {
  templates: TemplateRecord[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (templateId: string) => void;
}

type Phase = 'idle' | 'lifting' | 'flying' | 'flashing' | 'settled';

function SkeletonCard() {
  return (
    <div
      className="rounded-2xl border p-5 flex-shrink-0 overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border)',
        width: '180px',
        height: '130px',
      }}
    >
      <div className="skeleton-pulse w-8 h-8 rounded-xl mb-3" style={{ backgroundColor: 'var(--bg-tertiary)' }} />
      <div className="skeleton-pulse h-3.5 rounded-lg mb-2" style={{ backgroundColor: 'var(--bg-tertiary)', width: '70%' }} />
      <div className="skeleton-pulse h-3 rounded-lg mb-1" style={{ backgroundColor: 'var(--bg-tertiary)' }} />
      <div className="skeleton-pulse h-3 rounded-lg" style={{ backgroundColor: 'var(--bg-tertiary)', width: '55%' }} />
    </div>
  );
}

/** Deterministic gradient per template color seed */
function gradientFor(color: string): string {
  return `linear-gradient(135deg, ${color}, ${color}99)`;
}

export function TemplateSelector({ templates, isLoading, selectedId, onSelect }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [activeId, setActiveId] = useState<string | null>(selectedId);
  const [showZap, setShowZap] = useState(false);
  const timerRefs = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Sync external selectedId → phase settled immediately (e.g. coming from URL param)
  useEffect(() => {
    if (selectedId && selectedId !== activeId) {
      setActiveId(selectedId);
      setPhase('settled');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Clear timers on unmount
  useEffect(() => () => timerRefs.current.forEach(clearTimeout), []);

  const clearTimers = () => {
    timerRefs.current.forEach(clearTimeout);
    timerRefs.current = [];
  };

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timerRefs.current.push(id);
  };

  const handleSelect = (id: string) => {
    if (phase !== 'idle' && phase !== 'settled') return; // mid-animation guard
    clearTimers();

    setActiveId(id);
    setPhase('lifting');

    // Stage 2 — fly
    scheduleTimer(() => setPhase('flying'), 160);

    // Stage 3 — flash + zap icon
    scheduleTimer(() => {
      setPhase('flashing');
      setShowZap(true);
    }, 420);

    // Hide zap
    scheduleTimer(() => setShowZap(false), 980);

    // Stage 4 — settled (grid collapses, badge shows)
    scheduleTimer(() => {
      setPhase('settled');
      onSelect(id);
    }, 620);
  };

  const handleDeselect = () => {
    clearTimers();
    setPhase('idle');
    setActiveId(null);
    setShowZap(false);
  };

  const selected = templates.find(t => t.template_id === activeId);
  const selectedColor = selected ? templateColor(selected.name) : 'var(--accent)';

  if (isLoading) {
    return (
      <div className="flex gap-3 overflow-x-auto pb-2">
        {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, var(--accent)20, var(--accent)10)' }}>
          <Zap size={24} style={{ color: 'var(--accent)' }} />
        </div>
        <p className="text-sm font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
          No templates yet — create your first one.
        </p>
        <Link
          href="/templates/new"
          className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl transition-all hover:opacity-90 hover:scale-105 active:scale-95"
          style={{ background: 'linear-gradient(135deg, var(--accent), #9B8FFF)', color: '#fff' }}
        >
          Create template →
        </Link>
      </div>
    );
  }

  // ── Settled state: show badge instead of grid ─────────────────────
  if (phase === 'settled' && selected) {
    return (
      <div className="relative">
        <div className="badge-slide-in flex items-center gap-3 px-4 py-3 rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: selectedColor,
            borderWidth: '1.5px',
            boxShadow: `0 0 16px ${selectedColor}30`,
          }}
        >
          {/* Icon */}
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
            style={{ background: gradientFor(selectedColor) }}
          >
            {selected.name[0]?.toUpperCase() || 'T'}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: selectedColor }}>
                Active Template
              </span>
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: selectedColor }} />
            </div>
            <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {selected.name}
            </div>
          </div>

          {/* Checkmark */}
          <div
            className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: selectedColor }}
          >
            <Check size={14} color="#fff" strokeWidth={3} />
          </div>

          {/* Deselect */}
          <button
            onClick={handleDeselect}
            className="w-7 h-7 flex items-center justify-center rounded-xl transition-all hover:opacity-70"
            style={{ color: 'var(--text-tertiary)', backgroundColor: 'var(--bg-tertiary)' }}
            aria-label="Change template"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  // ── Card grid ────────────────────────────────────────────────────
  return (
    <div>
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}
      >
        {templates.map(template => {
          const color = templateColor(template.name);
          const isChosen = template.template_id === activeId;
          const isOther = activeId !== null && !isChosen;

          let cardClass = '';
          if (isChosen && phase === 'lifting') cardClass = 'card-lifting';
          if (isChosen && phase === 'flying')  cardClass = 'card-flying';
          if (isOther && (phase === 'lifting' || phase === 'flying')) cardClass = 'card-dimmed';

          return (
            <button
              key={template.template_id}
              onClick={() => handleSelect(template.template_id)}
              className={`rounded-2xl border p-4 text-left transition-all duration-200 ${cardClass}`}
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: isChosen && phase === 'idle' ? color : 'var(--border)',
                borderWidth: '1.5px',
                cursor: phase !== 'idle' && phase !== 'settled' ? 'not-allowed' : 'pointer',
              }}
              onMouseEnter={e => {
                if (phase === 'idle') {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = `0 8px 32px ${color}30`;
                  e.currentTarget.style.borderColor = color;
                }
              }}
              onMouseLeave={e => {
                if (phase === 'idle') {
                  e.currentTarget.style.transform = '';
                  e.currentTarget.style.boxShadow = '';
                  e.currentTarget.style.borderColor = 'var(--border)';
                }
              }}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{ background: gradientFor(color) }}
                >
                  {template.name[0]?.toUpperCase() || 'T'}
                </div>
                {isChosen && phase === 'idle' && (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: color }}
                  >
                    <Check size={11} color="#fff" strokeWidth={3} />
                  </div>
                )}
              </div>
              <div className="font-bold text-sm mb-1 truncate" style={{ color: 'var(--text-primary)' }}>
                {template.name}
              </div>
              <div className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                {truncate(template.description || 'No description', 55)}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

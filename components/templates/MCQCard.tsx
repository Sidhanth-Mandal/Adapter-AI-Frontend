'use client';

import { useState, useRef } from 'react';
import { Check, Pencil, ChevronRight } from 'lucide-react';
import type { MCQQuestion } from '@/types';

interface MCQCardProps {
  questions: MCQQuestion[];
  /** Called when the user submits all answers */
  onSubmit: (prompt: string) => void;
  disabled?: boolean;
}

const OPTION_LABELS: Record<string, string> = {
  a: 'A',
  b: 'B',
  c: 'C',
  d: 'D',
};

export function MCQCard({ questions, onSubmit, disabled }: MCQCardProps) {
  // selections[qIndex] = label of selected option (or null)
  const [selections, setSelections] = useState<(string | null)[]>(
    () => questions.map(() => null)
  );
  // customText[qIndex] = free-text for the "custom" option
  const [customText, setCustomText] = useState<string[]>(
    () => questions.map(() => '')
  );
  const [submitted, setSubmitted] = useState(false);
  const customRefs = useRef<(HTMLInputElement | null)[]>([]);

  const allAnswered = selections.every((sel, i) => {
    if (sel === null) return false;
    if (sel === 'custom') return customText[i].trim().length > 0;
    return true;
  });

  const handleSelect = (qIndex: number, label: string) => {
    if (submitted || disabled) return;
    setSelections(prev => {
      const next = [...prev];
      next[qIndex] = label;
      return next;
    });
    // Auto-focus the custom input when "custom" is selected
    if (label === 'custom') {
      setTimeout(() => customRefs.current[qIndex]?.focus(), 50);
    }
  };

  const handleCustomChange = (qIndex: number, value: string) => {
    setCustomText(prev => {
      const next = [...prev];
      next[qIndex] = value;
      return next;
    });
  };

  const handleSubmit = () => {
    if (!allAnswered || submitted || disabled) return;
    setSubmitted(true);

    // Build the prompt string as per the API spec
    const lines = questions.map((q, i) => {
      const label = selections[i]!;
      if (label === 'custom') {
        return `For "${q.question}" I choose: ${customText[i].trim()} (my own answer)`;
      }
      const opt = q.options.find(o => o.label === label);
      return `For "${q.question}" I choose: ${label}) ${opt?.text || ''}`;
    });

    onSubmit(lines.join('\n'));
  };

  return (
    <div className="mcq-container message-animate">
      {questions.map((q, qIndex) => {
        const selected = selections[qIndex];
        const standardOpts = q.options.filter(o => o.label !== 'custom');
        const customOpt = q.options.find(o => o.label === 'custom');

        return (
          <div key={qIndex} className="mcq-question-block">
            {/* Question heading */}
            <div className="mcq-question-heading">
              <span className="mcq-q-number">{qIndex + 1}</span>
              <span className="mcq-q-text">{q.question}</span>
            </div>

            {/* Standard options a–d */}
            <div className="mcq-options-grid">
              {standardOpts.map(opt => {
                const isSelected = selected === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleSelect(qIndex, opt.label)}
                    disabled={submitted || disabled}
                    className={`mcq-option-btn ${isSelected ? 'mcq-option-selected' : ''}`}
                    id={`mcq-q${qIndex}-opt-${opt.label}`}
                  >
                    <span className={`mcq-option-tick ${isSelected ? 'mcq-tick-active' : ''}`}>
                      {isSelected ? <Check size={11} strokeWidth={3} /> : OPTION_LABELS[opt.label]}
                    </span>
                    <span className="mcq-option-text">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom / free-text option */}
            {customOpt && (
              <button
                type="button"
                onClick={() => handleSelect(qIndex, 'custom')}
                disabled={submitted || disabled}
                className={`mcq-custom-btn ${selected === 'custom' ? 'mcq-option-selected' : ''}`}
                id={`mcq-q${qIndex}-opt-custom`}
              >
                <span className={`mcq-option-tick ${selected === 'custom' ? 'mcq-tick-active' : ''}`}>
                  {selected === 'custom' ? <Check size={11} strokeWidth={3} /> : <Pencil size={11} />}
                </span>
                {selected === 'custom' ? (
                  <input
                    ref={el => { customRefs.current[qIndex] = el; }}
                    className="mcq-custom-input"
                    placeholder="Type your own answer…"
                    value={customText[qIndex]}
                    onChange={e => handleCustomChange(qIndex, e.target.value)}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => e.key === 'Enter' && allAnswered && handleSubmit()}
                    disabled={submitted || disabled}
                    id={`mcq-q${qIndex}-custom-input`}
                  />
                ) : (
                  <span className="mcq-option-text" style={{ color: 'var(--text-tertiary)' }}>
                    Type my own answer…
                  </span>
                )}
              </button>
            )}
          </div>
        );
      })}

      {/* Submit button */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={!allAnswered || submitted || disabled}
        className={`mcq-submit-btn ${allAnswered && !submitted ? 'mcq-submit-ready' : ''}`}
        id="mcq-submit-btn"
      >
        {submitted ? (
          <>
            <Check size={14} strokeWidth={3} />
            Submitted
          </>
        ) : (
          <>
            Continue
            <ChevronRight size={14} />
          </>
        )}
      </button>
    </div>
  );
}

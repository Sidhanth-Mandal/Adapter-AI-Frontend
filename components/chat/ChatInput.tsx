'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { ArrowUp, Paperclip, X } from 'lucide-react';

interface Props {
  onSend: (text: string, attachment?: { file: File; base64: string }) => void;
  isLoading?: boolean;
  placeholder?: string;
  disabled?: boolean;
  flashClass?: string;
  sendPulse?: boolean;
}

export function ChatInput({
  onSend,
  isLoading,
  placeholder = 'Send a message…',
  disabled,
  flashClass = '',
  sendPulse = false,
}: Props) {
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<{ file: File; base64: string } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const maxHeight = 24 * 8;
    ta.style.height = Math.min(ta.scrollHeight, maxHeight) + 'px';
  }, [text]);

  const canSend = text.trim().length > 0 && !isLoading && !disabled;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    onSend(text.trim(), attachment || undefined);
    setText('');
    setAttachment(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [canSend, text, attachment, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    setAttachment({ file, base64 });
    e.target.value = '';
  };

  const removeAttachment = () => setAttachment(null);

  return (
    <div
      className={`rounded-2xl border transition-all duration-200 input-focus-ring ${flashClass}`}
      style={{
        backgroundColor: 'var(--bg-input)',
        borderColor: 'var(--border)',
        boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
      }}
    >
      {/* Attachment chip */}
      {attachment && (
        <div className="px-4 pt-3 flex items-center">
          <div
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl"
            style={{
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border)',
            }}
          >
            <Paperclip size={11} style={{ color: 'var(--accent)' }} />
            <span className="max-w-[200px] truncate">{attachment.file.name}</span>
            <button
              onClick={removeAttachment}
              className="ml-1 hover:opacity-60 transition-opacity"
            >
              <X size={11} />
            </button>
          </div>
        </div>
      )}

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={text}
        onChange={e => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={disabled ? 'Select a template to start chatting…' : placeholder}
        disabled={disabled || isLoading}
        rows={1}
        className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm leading-relaxed disabled:opacity-50"
        style={{
          color: 'var(--text-primary)',
          maxHeight: '192px',
          minHeight: '52px',
        }}
      />

      {/* Bottom row */}
      <div className="flex items-center justify-between px-3 pb-3">
        <div className="flex items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.docx,image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isLoading}
            className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-[var(--bg-tertiary)] disabled:opacity-40"
            style={{ color: 'var(--text-tertiary)' }}
            aria-label="Attach file"
          >
            <Paperclip size={16} />
          </button>
        </div>

        <button
          onClick={handleSend}
          disabled={!canSend}
          className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90 ${sendPulse ? 'send-pulse' : ''}`}
          style={{
            background: canSend
              ? 'linear-gradient(135deg, var(--accent), #9B8FFF)'
              : 'var(--bg-tertiary)',
            color: canSend ? '#fff' : 'var(--text-tertiary)',
            boxShadow: canSend ? '0 2px 12px var(--accent-glow)' : 'none',
            opacity: canSend ? 1 : 0.4,
          }}
          aria-label="Send message"
        >
          <ArrowUp size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

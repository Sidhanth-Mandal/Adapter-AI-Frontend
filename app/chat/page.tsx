'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Zap } from 'lucide-react';
import { TemplateSelector } from '@/components/chat/TemplateSelector';
import { ChatInput } from '@/components/chat/ChatInput';
import { useTemplates } from '@/hooks/useTemplates';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function NewChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { templates, isLoading } = useTemplates();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [inputFlashClass, setInputFlashClass] = useState('');
  const [sendPulse, setSendPulse] = useState(false);
  const [showZap, setShowZap] = useState(false);
  const timerRefs = useRef<ReturnType<typeof setTimeout>[]>([]);

  const username = typeof window !== 'undefined'
    ? localStorage.getItem('adapterai_username') || ''
    : '';

  // Pre-select template from query param
  useEffect(() => {
    const templateParam = searchParams.get('template');
    if (templateParam) {
      setSelectedTemplateId(templateParam);
    }
  }, [searchParams]);

  useEffect(() => () => timerRefs.current.forEach(clearTimeout), []);

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timerRefs.current.push(id);
  };

  const handleTemplateSelect = (id: string) => {
    setSelectedTemplateId(id);

    // Stage 3: flash input + zap pop
    setInputFlashClass('input-flash');
    setShowZap(true);

    scheduleTimer(() => {
      setInputFlashClass('');
      setShowZap(false);
    }, 700);

    // Stage 4: pulse send button
    scheduleTimer(() => {
      setSendPulse(true);
      scheduleTimer(() => setSendPulse(false), 600);
    }, 600);
  };

  const handleSend = (text: string, attachment?: { file: File; base64: string }) => {
    if (!selectedTemplateId) return;

    const convId = crypto.randomUUID();
    const params = new URLSearchParams({ template: selectedTemplateId });

    if (attachment) {
      sessionStorage.setItem(`pending_attachment_${convId}`, JSON.stringify({
        file_name: attachment.file.name,
        mime_type: attachment.file.type,
        file_content_b64: attachment.base64,
      }));
    }
    sessionStorage.setItem(`pending_message_${convId}`, text);
    router.push(`/chat/${convId}?${params.toString()}`);
  };

  const selectedTemplate = templates.find(t => t.template_id === selectedTemplateId);

  return (
    <div className="h-full flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden">
      {/* Subtle background blobs */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full opacity-[0.04] pointer-events-none blur-3xl"
        style={{ background: 'radial-gradient(ellipse, var(--accent), transparent 70%)' }}
      />

      <div className="w-full max-w-[740px] relative">
        {/* Hero greeting */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-extrabold mb-1" style={{ color: 'var(--text-primary)' }}>
            {getGreeting()}{username ? `, ${username}` : ''}
          </h1>
          <div className="gradient-underline inline-block">
            <span className="text-2xl font-extrabold" style={{ color: 'var(--accent)' }}>
              What are we building today?
            </span>
          </div>
          <p className="text-sm mt-3" style={{ color: 'var(--text-tertiary)' }}>
            Pick a template below, then describe your task
          </p>
        </div>

        {/* Template selector */}
        <div className="mb-6">
          <TemplateSelector
            templates={templates}
            isLoading={isLoading}
            selectedId={selectedTemplateId}
            onSelect={handleTemplateSelect}
          />
        </div>

        {/* Zap pop animation above input */}
        <div className="relative">
          {showZap && (
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 zap-pop pointer-events-none z-10">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, var(--accent), #C084FC)' }}
              >
                <Zap size={18} color="#fff" fill="#fff" />
              </div>
            </div>
          )}

          <ChatInput
            onSend={handleSend}
            disabled={!selectedTemplateId}
            flashClass={inputFlashClass}
            sendPulse={sendPulse}
            placeholder={
              selectedTemplate
                ? `Message ${selectedTemplate.name}…`
                : 'Select a template above to start chatting…'
            }
          />
        </div>

        {!selectedTemplateId && templates.length > 0 && (
          <p className="text-center text-xs mt-3" style={{ color: 'var(--text-tertiary)' }}>
            ↑ Select a template to unlock the chat
          </p>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense>
      <NewChatContent />
    </Suspense>
  );
}

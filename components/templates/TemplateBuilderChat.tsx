'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LayoutTemplate } from 'lucide-react';
import Link from 'next/link';
import { ChatInput } from '@/components/chat/ChatInput';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { TemplateBuildingStatus } from './TemplateBuildingStatus';
import { MCQCard } from './MCQCard';
import { apiClient } from '@/lib/api';
import type { UIMessage, TemplateRecord } from '@/types';

type Phase = 'loading' | 'gathering' | 'building' | 'done';

export function TemplateBuilderChat() {
  const router = useRouter();
  const templateIdRef = useRef<string>(crypto.randomUUID());
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [isLoading, setIsLoading] = useState(false);
  const [doneTemplate, setDoneTemplate] = useState<TemplateRecord | null>(null);
  const [pendingMCQ, setPendingMCQ] = useState(false); // true while last assistant msg has unanswered MCQ
  const pollCountRef = useRef(0);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, phase]);

  // Start polling after 3rd user message
  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) return;

    pollIntervalRef.current = setInterval(async () => {
      pollCountRef.current += 1;
      if (pollCountRef.current > 20) {
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
        return;
      }

      try {
        const data = await apiClient.loadTemplates();
        const found = data.templates.find(
          t => t.template_id === templateIdRef.current
        );
        if (found) {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setDoneTemplate(found);
          setPhase('done');
        }
      } catch {}
    }, 5000);
  }, []);

  // Clean up polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Initial message
  useEffect(() => {
    const sendInitial = async () => {
      const streamingId = crypto.randomUUID();
      setMessages([{
        id: streamingId,
        role: 'assistant',
        content: '',
        isStreaming: true,
      }]);

      try {
        const res = await apiClient.tempChat({
          template_id: templateIdRef.current,
          user_prompt: 'Hello, I want to create a new assistant.',
        });

        if (res.questions && res.questions.length > 0) {
          // Show preamble as plain text (if any), then MCQ card as a separate message
          const msgs: UIMessage[] = [];
          if (res.preamble) {
            msgs.push({ id: crypto.randomUUID(), role: 'assistant', content: res.preamble });
          }
          msgs.push({
            id: streamingId,
            role: 'assistant',
            content: '',
            mcqQuestions: res.questions,
          });
          setMessages(msgs);
          setPendingMCQ(true);
        } else {
          setMessages([{ id: streamingId, role: 'assistant', content: res.response }]);
        }
        setPhase('gathering');
      } catch {
        setMessages([{
          id: streamingId,
          role: 'assistant',
          content: "Hi! I'll help you build a custom assistant. What would you like it to do?",
        }]);
        setPhase('gathering');
      }
    };

    sendInitial();
  }, []);

  const handleSend = async (text: string) => {
    if (phase !== 'gathering' || isLoading) return;

    const userMsgId = crypto.randomUUID();
    const streamingId = crypto.randomUUID();

    setMessages(prev => [
      ...prev,
      { id: userMsgId, role: 'user', content: text },
      { id: streamingId, role: 'assistant', content: '', isStreaming: true },
    ]);
    setIsLoading(true);

    try {
      const res = await apiClient.tempChat({
        template_id: templateIdRef.current,
        user_prompt: text,
      });

      const isComplete =
        res.response.toLowerCase().includes('your assistant is ready') ||
        res.response.toLowerCase().includes('template has been created') ||
        res.response.toLowerCase().includes("i've created") ||
        res.response.toLowerCase().includes('is now ready');

      if (res.questions && res.questions.length > 0) {
        // Replace the streaming placeholder with preamble + MCQ card
        const newMsgs: UIMessage[] = [];
        if (res.preamble) {
          newMsgs.push({ id: crypto.randomUUID(), role: 'assistant', content: res.preamble });
        }
        newMsgs.push({
          id: streamingId,
          role: 'assistant',
          content: '',
          mcqQuestions: res.questions,
        });
        setMessages(prev => [
          ...prev.filter(m => m.id !== streamingId),
          ...newMsgs,
        ]);
        setPendingMCQ(true);
      } else {
        setMessages(prev => prev.map(m =>
          m.id === streamingId
            ? { ...m, content: res.response, isStreaming: false }
            : m
        ));
        setPendingMCQ(false);

        if (isComplete) {
          setPhase('building');
          startPolling();
        }
      }
    } catch {
      setMessages(prev => prev.map(m =>
        m.id === streamingId
          ? { ...m, content: 'Something went wrong. Please try again.', isStreaming: false, hasError: true }
          : m
      ));
      setPendingMCQ(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: 'var(--bg-primary)' }}
    >
      {/* Top bar */}
      <div
        className="flex items-center gap-3 px-6 py-4 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border)' }}
      >
        <Link
          href="/templates"
          className="flex items-center gap-1.5 text-sm transition-opacity hover:opacity-70"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={15} />
          Back
        </Link>
        <div className="h-4 w-px" style={{ backgroundColor: 'var(--border)' }} />
        <LayoutTemplate size={15} style={{ color: 'var(--accent)' }} />
        <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
          Template Builder
        </span>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[720px] mx-auto px-6 py-4">
          {phase === 'loading' && (
            <TypingIndicator />
          )}

          {messages.map(message => {
            if (message.isStreaming) return <TypingIndicator key={message.id} />;
            if (message.mcqQuestions && message.mcqQuestions.length > 0) {
              return (
                <div key={message.id} className="group flex gap-3 py-4 message-animate">
                  {/* Sparkles avatar */}
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent), #C084FC)',
                      boxShadow: '0 2px 12px var(--accent-glow)',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <MCQCard
                      questions={message.mcqQuestions}
                      onSubmit={(prompt) => {
                        setPendingMCQ(false);
                        handleSend(prompt);
                      }}
                      disabled={isLoading || phase !== 'gathering'}
                    />
                  </div>
                </div>
              );
            }
            return <MessageBubble key={message.id} message={message} />;
          })}

          {(phase === 'building' || phase === 'done') && (
            <TemplateBuildingStatus isDone={phase === 'done'} />
          )}

          {phase === 'done' && doneTemplate && (
            <div
              className="mt-4 rounded-xl border p-5 message-animate"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: '#10B981',
                borderWidth: '2px',
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: '#10B981' }}
                >
                  <span className="text-white text-xs">✓</span>
                </div>
                <span className="font-semibold text-sm" style={{ color: '#10B981' }}>
                  Your assistant is ready!
                </span>
              </div>
              <h3 className="font-semibold text-base mb-1" style={{ color: 'var(--text-primary)' }}>
                {doneTemplate.name}
              </h3>
              {doneTemplate.description && (
                <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                  {doneTemplate.description}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => router.push(`/chat?template=${templateIdRef.current}`)}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                >
                  Start chatting →
                </button>
                <Link
                  href="/templates"
                  className="px-4 py-2 rounded-lg text-sm font-medium border transition-colors hover:bg-[var(--bg-tertiary)]"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Back to templates
                </Link>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div
        className="border-t flex-shrink-0"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="max-w-[720px] mx-auto px-6 py-4">
          <ChatInput
            onSend={handleSend}
            isLoading={isLoading}
            disabled={phase !== 'gathering' || pendingMCQ}
            placeholder={pendingMCQ ? 'Answer the questions above to continue…' : 'Describe what you want your assistant to do…'}
          />
        </div>
      </div>
    </div>
  );
}

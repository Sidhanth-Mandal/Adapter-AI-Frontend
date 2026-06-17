'use client';

import { useState, useEffect, useCallback, Suspense, useRef } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { LayoutTemplate, Trash2, RefreshCw } from 'lucide-react';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { ChatInput } from '@/components/chat/ChatInput';
import { ToastContainer } from '@/components/ui/Toast';
import { apiClient } from '@/lib/api';
import { useConversations } from '@/hooks/useConversations';
import { useTemplates } from '@/hooks/useTemplates';
import { useToast } from '@/hooks/useToast';
import type { UIMessage } from '@/types';

function ConversationContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const convId = params.convId as string;
  const templateQueryParam = searchParams.get('template');

  const { conversations, refetch: refetchConvs, deleteConversation } = useConversations();
  const { templates } = useTemplates();
  const { toasts, addToast, dismissToast } = useToast();

  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  // templateId is resolved from URL param first, then from conversations list
  const [templateId, setTemplateId] = useState<string | null>(templateQueryParam);
  const [isNewConv, setIsNewConv] = useState(!!templateQueryParam);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pendingSentRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  // Resolve templateId from conversations list when not in URL
  useEffect(() => {
    if (templateId) return; // already resolved
    if (conversations.length === 0) return;
    const conv = conversations.find(c => c.conv_id === convId);
    if (conv) setTemplateId(conv.template_id);
  }, [conversations, convId, templateId]);

  // NOTE: We intentionally do NOT abort on unmount here.
  // React 18 Strict Mode does a simulated unmount+remount in dev; aborting
  // here would kill the first stream before it produces any events, and
  // pendingSentRef prevents a re-send on the second mount — leaving the
  // streaming placeholder frozen forever.
  // The abort inside sendMessage() already cancels any PREVIOUS in-flight
  // stream whenever a NEW message is sent, which is the only cancellation
  // that actually matters.

  const sendMessage = useCallback(async (
    text: string,
    attachmentData?: { file_name: string; mime_type: string; file_content_b64: string } | null,
    attachmentName?: string
  ) => {
    const tid = templateId ?? templateQueryParam;
    console.log('[sendMessage] called — tid:', tid, '| text:', text.slice(0, 40));
    if (!tid) {
      console.warn('[sendMessage] no templateId — aborting');
      addToast('No template assigned to this conversation.');
      return;
    }

    // Cancel any previous in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsgId = crypto.randomUUID();
    const streamingId = crypto.randomUUID();

    setMessages(prev => [
      ...prev,
      { id: userMsgId, role: 'user', content: text, attachmentName },
      { id: streamingId, role: 'assistant', content: '', isStreaming: true, toolCalls: [] },
    ]);
    setIsLoading(true);

    const req = {
      conv_id: convId,
      template_id: tid,
      user_prompt: text,
      ...(attachmentData && {
        attachment: attachmentData,
        if_attachment: true,
      }),
    };

    try {
      await apiClient.chatStream(
        req,
        {
          onToolCall: (tool, args) => {
            setMessages(prev => prev.map(m =>
              m.id === streamingId
                ? { ...m, toolCalls: [...(m.toolCalls ?? []), { tool, args }] }
                : m
            ));
          },

          onToken: (content) => {
            setMessages(prev => prev.map(m =>
              m.id === streamingId
                ? {
                    ...m,
                    // Clear tool call pills the moment text starts arriving
                    toolCalls: [],
                    content: m.content + content,
                  }
                : m
            ));
          },

          onDone: (_doneConvId, _attachmentId) => {
            setMessages(prev => prev.map(m =>
              m.id === streamingId
                ? { ...m, isStreaming: false, toolCalls: [] }
                : m
            ));
            refetchConvs();
            setIsNewConv(false);
          },

          onError: (detail) => {
            console.error('[chat/stream] stream error event:', detail);
            setMessages(prev => prev.map(m =>
              m.id === streamingId
                ? {
                    ...m,
                    content: detail || 'Something went wrong. Please try again.',
                    isStreaming: false,
                    hasError: true,
                    toolCalls: [],
                  }
                : m
            ));
            addToast(detail || 'Stream error. Please try again.');
          },
        },
        controller.signal,
      );
    } catch (err: any) {
      // AbortError fires when sendMessage() cancels the previous request
      // because the user sent a new message — silently ignore it.
      if (err?.name === 'AbortError') return;

      console.error('[chat/stream] fetch/stream error:', err);
      setMessages(prev => prev.map(m =>
        m.id === streamingId
          ? {
              ...m,
              content: 'Something went wrong. Please try again.',
              isStreaming: false,
              hasError: true,
              toolCalls: [],
            }
          : m
      ));
      addToast(err?.detail || 'Failed to send message. Check your connection.');
    } finally {
      setIsLoading(false);
    }
  }, [convId, templateId, templateQueryParam, refetchConvs, addToast]);

  // Load chat history or send pending first message
  useEffect(() => {
    if (pendingSentRef.current) return; // guard against double-fire in StrictMode

    const loadHistory = async () => {
      setIsHistoryLoading(true);
      setHistoryError(false);

      const pendingMsg = typeof window !== 'undefined'
        ? sessionStorage.getItem(`pending_message_${convId}`)
        : null;
      const pendingAttachmentStr = typeof window !== 'undefined'
        ? sessionStorage.getItem(`pending_attachment_${convId}`)
        : null;

      if (pendingMsg && templateQueryParam) {
        pendingSentRef.current = true;
        sessionStorage.removeItem(`pending_message_${convId}`);
        sessionStorage.removeItem(`pending_attachment_${convId}`);
        setIsHistoryLoading(false);

        const pendingAttachment = pendingAttachmentStr ? JSON.parse(pendingAttachmentStr) : null;
        sendMessage(pendingMsg, pendingAttachment, pendingAttachment?.file_name);
        return;
      }

      try {
        const history = await apiClient.loadChatHistory(convId);
        setMessages(history.map(m => ({
          id: m.message_id,
          role: m.role,
          content: m.content,
        })));
        setIsNewConv(false);
        setHistoryError(false);
      } catch {
        setMessages([]);
        setIsNewConv(true);
        setHistoryError(true);
      } finally {
        setIsHistoryLoading(false);
      }
    };

    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convId]);

  const handleRetryLoad = () => {
    setHistoryError(false);
    setIsHistoryLoading(true);
    apiClient.loadChatHistory(convId)
      .then(history => {
        setMessages(history.map(m => ({
          id: m.message_id,
          role: m.role,
          content: m.content,
        })));
        setIsNewConv(false);
      })
      .catch(() => setHistoryError(true))
      .finally(() => setIsHistoryLoading(false));
  };

  const handleSend = useCallback((text: string, attachment?: { file: File; base64: string }) => {
    const attachmentData = attachment ? {
      file_name: attachment.file.name,
      mime_type: attachment.file.type,
      file_content_b64: attachment.base64,
    } : undefined;
    sendMessage(text, attachmentData, attachment?.file.name);
  }, [sendMessage]);

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await deleteConversation(convId);
    window.location.href = '/chat';
  };

  const template = templates.find(t => t.template_id === (templateId ?? templateQueryParam));

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-5 py-3 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, var(--accent)25, var(--accent)10)' }}
          >
            <LayoutTemplate size={14} style={{ color: 'var(--accent)' }} />
          </div>
          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {template?.name || 'Conversation'}
          </span>
          {isLoading && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: 'var(--accent)15',
                color: 'var(--accent)',
                border: '1px solid var(--accent)30',
              }}
            >
              Thinking…
            </span>
          )}
        </div>

        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Delete this conversation?</span>
            <button
              onClick={handleDelete}
              className="text-xs px-3 py-1.5 rounded-lg font-semibold transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff' }}
            >
              Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="text-xs px-3 py-1.5 rounded-lg border transition-colors hover:bg-[var(--bg-tertiary)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={handleDelete}
            className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-red-500/10"
            style={{ color: 'var(--text-tertiary)' }}
            aria-label="Delete conversation"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {/* Messages / Loading / Error */}
      {isHistoryLoading ? (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[720px] mx-auto px-6 py-6 space-y-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-3">
                {/* User bubble skeleton */}
                <div className="flex justify-end">
                  <div
                    className="skeleton-pulse h-10 rounded-2xl"
                    style={{ width: `${35 + i * 12}%` }}
                  />
                </div>
                {/* AI response skeleton */}
                <div className="flex gap-3">
                  <div className="skeleton-pulse w-8 h-8 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton-pulse h-4 rounded-lg" />
                    <div className="skeleton-pulse h-4 rounded-lg" style={{ width: '85%' }} />
                    <div className="skeleton-pulse h-4 rounded-lg" style={{ width: '60%' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : historyError ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center px-6">
            <div
              className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
            >
              <RefreshCw size={22} style={{ color: '#ef4444' }} />
            </div>
            <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Couldn't load conversation
            </p>
            <p className="text-xs mb-4" style={{ color: 'var(--text-tertiary)' }}>
              There was a problem fetching the chat history.
            </p>
            <button
              onClick={handleRetryLoad}
              className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:opacity-90 active:scale-95"
              style={{ background: 'linear-gradient(135deg, var(--accent), #9B8FFF)', color: '#fff' }}
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        </div>
      ) : (
        <ChatWindow messages={messages} isNewConversation={isNewConv} />
      )}

      {/* Input */}
      <div
        className="border-t flex-shrink-0"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-primary)' }}
      >
        <div className="max-w-[720px] mx-auto px-6 py-4">
          <ChatInput
            onSend={handleSend}
            isLoading={isLoading}
            placeholder={template ? `Message ${template.name}…` : 'Send a message…'}
          />
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function ConversationPage() {
  return (
    <Suspense>
      <ConversationContent />
    </Suspense>
  );
}

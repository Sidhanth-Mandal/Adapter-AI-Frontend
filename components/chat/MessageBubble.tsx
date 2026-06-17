'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Copy, Check, Paperclip, Sparkles, AlertCircle } from 'lucide-react';
import { ToolCallsDisplay } from './ToolCallsDisplay';
import type { UIMessage } from '@/types';

function CodeBlock({ children, className }: { children: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  const language = className?.replace('language-', '') || 'code';
  const code = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500/60" />
          <span className="w-2 h-2 rounded-full bg-yellow-500/60" />
          <span className="w-2 h-2 rounded-full bg-green-500/60" />
          <span className="ml-2">{language}</span>
        </span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs transition-all hover:opacity-80 px-2 py-1 rounded-md"
          style={{ backgroundColor: copied ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.06)' }}
        >
          {copied ? (
            <><Check size={11} style={{ color: '#22C55E' }} /><span style={{ color: '#22C55E' }}>Copied!</span></>
          ) : (
            <><Copy size={11} /><span>Copy</span></>
          )}
        </button>
      </div>
      <pre>
        <code className={className}>{code}</code>
      </pre>
    </div>
  );
}

interface Props {
  message: UIMessage;
}

/** The shared assistant avatar */
function AssistantAvatar() {
  return (
    <div
      className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
      style={{
        background: 'linear-gradient(135deg, var(--accent), #C084FC)',
        boxShadow: '0 2px 12px var(--accent-glow)',
      }}
    >
      <Sparkles size={14} color="#fff" />
    </div>
  );
}

export function MessageBubble({ message }: Props) {
  const [msgCopied, setMsgCopied] = useState(false);

  const handleCopyMsg = async () => {
    await navigator.clipboard.writeText(message.content);
    setMsgCopied(true);
    setTimeout(() => setMsgCopied(false), 2000);
  };

  /* ── User bubble ─────────────────────────────────────────── */
  if (message.role === 'user') {
    return (
      <div className="flex justify-end py-2 message-animate">
        <div className="max-w-[78%] min-w-0">
          {message.attachmentName && (
            <div
              className="flex items-center gap-1.5 text-xs mb-2 px-3 py-1.5 rounded-xl w-fit ml-auto"
              style={{
                backgroundColor: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border)',
              }}
            >
              <Paperclip size={11} />
              {message.attachmentName}
            </div>
          )}
          <div
            className="px-4 py-3 rounded-2xl text-sm leading-relaxed text-white"
            style={{
              background: 'linear-gradient(135deg, var(--user-bubble-from), var(--user-bubble-to))',
              boxShadow: '0 4px 16px var(--accent-glow)',
            }}
          >
            {message.content}
            {message.hasError && (
              <div className="flex items-center gap-1.5 mt-2 text-xs text-red-300">
                <AlertCircle size={12} />
                Failed to send — please try again
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ── Assistant — streaming: tool-call phase ──────────────── */
  if (message.isStreaming && message.toolCalls && message.toolCalls.length > 0 && !message.content) {
    return (
      <div className="flex gap-3 py-4 message-animate">
        <AssistantAvatar />
        <div className="flex-1 min-w-0 pt-0.5">
          <ToolCallsDisplay toolCalls={message.toolCalls} />
        </div>
      </div>
    );
  }

  /* ── Assistant — streaming: token phase (partial text) ───── */
  if (message.isStreaming && message.content) {
    return (
      <div className="flex gap-3 py-4 message-animate">
        <AssistantAvatar />
        <div className="flex-1 min-w-0">
          {/* Show any still-active tool calls as a compact strip */}
          {message.toolCalls && message.toolCalls.length > 0 && (
            <div className="mb-2">
              <ToolCallsDisplay toolCalls={message.toolCalls} />
            </div>
          )}
          <div className="text-sm leading-relaxed prose-chat" style={{ color: 'var(--text-primary)' }}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                code({ node, className, children, ...props }: any) {
                  const isInline = !className;
                  if (isInline) {
                    return <code className={className} {...props}>{children}</code>;
                  }
                  return <CodeBlock className={className}>{children}</CodeBlock>;
                },
                pre({ children }) {
                  return <>{children}</>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
            <span className="streaming-cursor" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  /* ── Assistant — streaming: initial wait (no tool calls yet) */
  if (message.isStreaming) {
    return (
      <div className="flex gap-3 py-4 message-animate">
        <AssistantAvatar />
        <div className="flex items-center gap-1.5 pt-1">
          <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)', animationDelay: '0ms' }} />
          <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)', animationDelay: '180ms' }} />
          <span className="typing-dot w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)', animationDelay: '360ms' }} />
        </div>
      </div>
    );
  }

  /* ── Assistant — final/complete message ─────────────────── */
  return (
    <div className="group flex gap-3 py-4 message-animate">
      <AssistantAvatar />

      <div className="flex-1 min-w-0">
        <div className="text-sm leading-relaxed prose-chat" style={{ color: 'var(--text-primary)' }}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{
              code({ node, className, children, ...props }: any) {
                const isInline = !className;
                if (isInline) {
                  return <code className={className} {...props}>{children}</code>;
                }
                return <CodeBlock className={className}>{children}</CodeBlock>;
              },
              pre({ children }) {
                return <>{children}</>;
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
          {message.hasError && (
            <div className="flex items-center gap-1.5 mt-2 text-xs" style={{ color: '#f87171' }}>
              <AlertCircle size={12} />
              Something went wrong — please try again
            </div>
          )}
        </div>

        {/* Copy button — appears on hover */}
        {!message.hasError && (
          <div className="mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <button
              onClick={handleCopyMsg}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg transition-all hover:opacity-80"
              style={{
                backgroundColor: msgCopied ? 'rgba(34,197,94,0.1)' : 'var(--bg-tertiary)',
                color: msgCopied ? '#22C55E' : 'var(--text-tertiary)',
                border: '1px solid var(--border)',
              }}
            >
              {msgCopied ? <Check size={11} /> : <Copy size={11} />}
              {msgCopied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

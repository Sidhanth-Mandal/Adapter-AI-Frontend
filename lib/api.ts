import { getToken, clearToken } from './auth';
import type {
  AuthResponse,
  ChatRequest,
  ChatResponse,
  TempChatRequest,
  TempChatResponse,
  MessageRecord,
  ConversationRecord,
  TemplateRecord,
} from '@/types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = true,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (requiresAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
    throw new ApiError(401, 'Unauthorized');
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {}
    throw new ApiError(res.status, detail);
  }

  return res.json();
}

class ApiClient {
  async signup(username: string, email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }, false);
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }, false);
  }

  async chat(req: ChatRequest): Promise<ChatResponse> {
    return request<ChatResponse>('/chat/', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async chatStream(
    req: ChatRequest,
    callbacks: {
      onToolCall: (tool: string, args: Record<string, unknown>) => void;
      onToken: (content: string) => void;
      onDone: (convId: string, attachmentId: string | null) => void;
      onError: (detail: string) => void;
    },
    signal?: AbortSignal,
  ): Promise<void> {
    const token = getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    console.log('[chatStream] POST', `${BASE_URL}/chat/stream`, req);
    const res = await fetch(`${BASE_URL}/chat/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify(req),
      signal,
    });

    console.log('[chatStream] response status:', res.status, res.headers.get('content-type'));

    if (res.status === 401) {
      clearToken();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new ApiError(401, 'Unauthorized');
    }

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const data = await res.json();
        detail = data.detail || detail;
      } catch {}
      throw new ApiError(res.status, detail);
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // SSE messages are separated by double newlines
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const part of parts) {
        // An SSE block may contain multiple field lines (e.g. "event:\ndata:").
        // Find the line that starts with "data:".
        const dataLine = part
          .split('\n')
          .map(l => l.trim())
          .find(l => l.startsWith('data:'));
        if (!dataLine) continue;

        const json = dataLine.slice('data:'.length).trim();
        try {
          const event = JSON.parse(json);
          console.debug('[chatStream] event:', event.type, event);

          if (event.type === 'tool_call') {
            callbacks.onToolCall(event.tool ?? '', event.args ?? {});
          } else if (event.type === 'token') {
            callbacks.onToken(event.content ?? '');
          } else if (event.type === 'done') {
            callbacks.onDone(event.conv_id ?? '', event.attachment_id ?? null);
          } else if (event.type === 'error') {
            callbacks.onError(event.detail ?? 'Unknown stream error');
            return;
          } else {
            console.warn('[chatStream] unknown event type:', event.type);
          }
        } catch (parseErr) {
          console.warn('[chatStream] JSON parse error on line:', dataLine, parseErr);
        }
      }
    }
    console.log('[chatStream] stream ended (no done event)');
  }

  async tempChat(req: TempChatRequest): Promise<TempChatResponse> {
    return request<TempChatResponse>('/tempchat/', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  }

  async loadChatHistory(convId: string): Promise<MessageRecord[]> {
    const res = await request<{ conv_id: string; messages: MessageRecord[] }>(
      `/loadchathistory/?conv_id=${encodeURIComponent(convId)}`
    );
    return res.messages;
  }

  async loadConversations(): Promise<{ user_id: string; conversations: ConversationRecord[] }> {
    return request<{ user_id: string; conversations: ConversationRecord[] }>('/loadconv/');
  }

  async deleteConversation(convId: string): Promise<{ deleted: boolean }> {
    return request<{ deleted: boolean }>(`/loadconv/${encodeURIComponent(convId)}`, {
      method: 'DELETE',
    });
  }

  async loadTemplates(): Promise<{ user_id: string; templates: TemplateRecord[] }> {
    return request<{ user_id: string; templates: TemplateRecord[] }>('/loadtemplate/');
  }

  async deleteTemplate(templateId: string): Promise<{ deleted: boolean }> {
    return request<{ deleted: boolean }>(`/loadtemplate/${encodeURIComponent(templateId)}`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();

export interface User {
  user_id: string;
  username: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: 'bearer';
}

export interface MessageRecord {
  message_id: string;
  conv_id: string;
  role: 'user' | 'assistant';
  content: string;
  token_count: number | null;
  sequence_number: number | null;
  created_at: string | null;
}

export interface ConversationRecord {
  conv_id: string;
  title: string | null;
  template_id: string;
  created_at: string | null;
  last_message_at: string | null;
}

export interface TemplateRecord {
  template_id: string;
  name: string;
  description: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ChatRequest {
  conv_id: string;
  template_id: string;
  user_prompt: string;
  attachment?: {
    file_name: string;
    mime_type: string;
    file_content_b64: string;
  };
  if_attachment?: boolean;
}

export interface ChatResponse {
  conv_id: string;
  response: string;
  attachment_id: string | null;
}

export interface TempChatRequest {
  template_id: string;
  user_prompt: string;
}

export interface MCQOption {
  label: string; // 'a' | 'b' | 'c' | 'd' | 'custom'
  text: string;  // always '' for 'custom'
}

export interface MCQQuestion {
  question: string;
  options: MCQOption[];
}

export interface TempChatResponse {
  template_id: string;
  preamble: string;
  questions: MCQQuestion[];
  response: string;
}

export interface StreamToolCall {
  tool: string;
  args: Record<string, unknown>;
}

export interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
  attachmentName?: string;
  hasError?: boolean;
  /** When set, render as MCQ cards instead of plain text */
  mcqQuestions?: MCQQuestion[];
  /** Tool calls accumulating during the tool_call streaming phase */
  toolCalls?: StreamToolCall[];
}

export interface ApiError {
  status: number;
  detail: string;
}

# `/chat/stream` — Streaming Chat Endpoint

## Overview

`POST /chat/stream` is the **streaming variant** of `POST /chat/`.  
It uses **Server-Sent Events (SSE)** to push structured JSON events to the
client as they are produced — tool calls appear before the answer begins, and
the final LLM response is delivered **token by token**.

The original `POST /chat/` endpoint is **unchanged** and can still be used
for non-streaming scenarios.

---

## Request

Identical to `POST /chat/` — same body, same auth header.

```
POST /chat/stream
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Body (JSON)

| Field | Type | Required | Description |
|---|---|---|---|
| `conv_id` | `string` | ✅ | Conversation UUID (new or existing) |
| `template_id` | `string` | ✅ | Template that drives the agent behaviour |
| `user_prompt` | `string` | ✅ | The user's message text |
| `if_attachment` | `boolean` | ❌ | Auto-set to `true` when `attachment` is present |
| `attachment` | `object` | ❌ | Optional file upload (see below) |

#### `attachment` object

| Field | Type | Description |
|---|---|---|
| `file_name` | `string` | Original filename, e.g. `"report.pdf"` |
| `mime_type` | `string` | MIME type, e.g. `"application/pdf"` |
| `file_content_b64` | `string` | Base64-encoded file bytes |

---

## Response

```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

The response body is a stream of SSE lines. Each line follows the standard
SSE format:

```
data: <JSON>\n\n
```

---

## Event Types

### 1. `tool_call`

Emitted **before** a tool is executed. One event per tool call.  
Use these to show a "thinking / using tool…" indicator in the UI.

```json
{
  "type": "tool_call",
  "tool": "web_search",
  "args": {
    "query": "current weather in London"
  }
}
```

| Field | Type | Description |
|---|---|---|
| `type` | `"tool_call"` | Event discriminator |
| `tool` | `string` | Tool name (see table below) |
| `args` | `object` | Arguments the agent is passing to the tool |

#### Known tool names

| Tool name | Description |
|---|---|
| `web_search` | General web search |
| `web_search_focused` | Focused web search with domain filtering |
| `fetch_page_content` | Fetch and extract text from a URL |
| `call_custom_tool_subagent` | Invoke a user-defined custom tool |
| `retrieve_from_documents` | RAG retrieval from uploaded files (only when `if_attachment=true`) |

---

### 2. `token`

Emitted for **each text chunk** of the final LLM response as it streams.  
Concatenate `content` values in order to reconstruct the full answer.

```json
{
  "type": "token",
  "content": "The weather in London"
}
```

| Field | Type | Description |
|---|---|---|
| `type` | `"token"` | Event discriminator |
| `content` | `string` | A chunk of the assistant's response text |

> **Note:** Individual chunks may be as small as a single character or as
> large as a sentence — this depends on the model's internal buffering.
> Do **not** assume any specific chunk size.

---

### 3. `done`

Emitted **once** at the very end, after all post-processing (DB persist,
summary, Redis update) has completed. The stream closes after this event.

```json
{
  "type": "done",
  "conv_id": "3f8a2b91-...",
  "attachment_id": null
}
```

| Field | Type | Description |
|---|---|---|
| `type` | `"done"` | Event discriminator |
| `conv_id` | `string` | Echoed conversation ID |
| `attachment_id` | `string \| null` | UUID of the uploaded file, or `null` if no attachment |

---

### 4. `error`

Emitted if an unrecoverable error occurs during the pipeline.  
The stream **closes immediately** after this event.

```json
{
  "type": "error",
  "detail": "Pipeline setup error: ..."
}
```

| Field | Type | Description |
|---|---|---|
| `type` | `"error"` | Event discriminator |
| `detail` | `string` | Human-readable error description |

---

## Typical Event Sequence

```
[tool_call events — 0 or more, each tool invoked by the agent]
  data: {"type":"tool_call","tool":"web_search","args":{"query":"..."}}

  data: {"type":"tool_call","tool":"fetch_page_content","args":{"url":"..."}}

[token events — one per LLM output chunk]
  data: {"type":"token","content":"Based on my research, "}

  data: {"type":"token","content":"the answer is ..."}

[done — single final event]
  data: {"type":"done","conv_id":"abc-123","attachment_id":null}
```

---

## JavaScript Integration Example

```javascript
async function streamChat({ convId, templateId, userPrompt, token }) {
  const response = await fetch('/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      conv_id: convId,
      template_id: templateId,
      user_prompt: userPrompt,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullResponse = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // Split on the SSE double-newline delimiter
    const parts = buffer.split('\n\n');
    buffer = parts.pop(); // keep the incomplete last part

    for (const part of parts) {
      const line = part.trim();
      if (!line.startsWith('data:')) continue;

      const json = line.slice('data:'.length).trim();
      const event = JSON.parse(json);

      if (event.type === 'tool_call') {
        // Show a "using tool…" indicator
        console.log(`[Tool] ${event.tool}`, event.args);
        showToolIndicator(event.tool, event.args);

      } else if (event.type === 'token') {
        // Append to the visible response text
        fullResponse += event.content;
        appendToResponseUI(event.content);

      } else if (event.type === 'done') {
        // Stream finished — clean up indicators
        hideToolIndicators();
        console.log('Done. attachment_id:', event.attachment_id);

      } else if (event.type === 'error') {
        console.error('Stream error:', event.detail);
        showErrorUI(event.detail);
        break;
      }
    }
  }

  return fullResponse;
}
```

---

## UI Rendering Guidelines

### Tool call phase
- When the first `tool_call` event arrives, show a loading/thinking indicator.
- Display each tool call with its name. Optionally show a human-friendly label:
  | `tool` | Suggested UI label |
  |---|---|
  | `web_search` | 🔍 Searching the web… |
  | `web_search_focused` | 🔍 Searching… |
  | `fetch_page_content` | 📄 Reading page… |
  | `call_custom_tool_subagent` | ⚙️ Running tool… |
  | `retrieve_from_documents` | 📎 Searching documents… |

### Token phase
- Clear the tool indicators when the first `token` event arrives.
- Append each `content` chunk directly to the message bubble (streaming effect).
- Parse markdown after the stream ends (or use an incremental markdown renderer).

### Done phase
- Mark the message as complete.
- Store `attachment_id` if present (links the upload to the message for future retrieval).

---

## Important Notes

### Buffering
- **Nginx**: The endpoint sets `X-Accel-Buffering: no` automatically.  
  Make sure your reverse proxy passes this header through.
- **Browser fetch**: Use `response.body.getReader()` (shown above) rather
  than `EventSource`, because `EventSource` does not support POST requests
  with a body or custom auth headers.

### Connection lifecycle
- The stream stays open until the `done` or `error` event is sent, then the
  server closes it.
- If the user navigates away, call `reader.cancel()` or abort the fetch with
  an `AbortController` to release the server connection.

### Error before stream opens
- Errors that happen before the stream starts (auth failure, bad request)
  are returned as standard HTTP error responses (4xx/5xx JSON), **not** as
  SSE events. Always check `response.ok` before reading the stream.

### Existing endpoint unchanged
- `POST /chat/` continues to work exactly as before and returns a single
  `ChatResponse` JSON object (`{ conv_id, response, attachment_id }`).
  Use it for environments where SSE is not supported.

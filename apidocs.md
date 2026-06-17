# AdapterAI — API Reference

**Base URL:** `http://localhost:8000`  
**Interactive Docs:** [`/docs`](http://localhost:8000/docs) (Swagger UI) · [`/redoc`](http://localhost:8000/redoc) (ReDoc)  
**API Version:** 1.0.0

---

## Authentication

All endpoints except `/auth/*` require a **Bearer JWT** in the `Authorization` header.

```
Authorization: Bearer <access_token>
```

Tokens are obtained from `POST /auth/token` or `POST /auth/login`.  
Tokens encode the `user_id` and are validated on every protected request.

---

## Table of Contents

| Method | Path | Description |
|--------|------|-------------|
| `GET` | [`/`](#get--health-check) | Health check |
| `POST` | [`/auth/signup`](#post-authsignup) | Register a new user |
| `POST` | [`/auth/token`](#post-authtoken) | OAuth2 form-based login |
| `POST` | [`/auth/login`](#post-authlogin) | JSON-body login |
| `POST` | [`/chat/`](#post-chat) | Send a message to the MainAgent |
| `POST` | [`/tempchat/`](#post-tempchat) | Send a message to the TemplateCreation agent |
| `GET` | [`/loadchathistory/`](#get-loadchathistory) | Fetch chat history for a conversation |
| `GET` | [`/loadconv/`](#get-loadconv) | List all conversations for the user |
| `DELETE` | [`/loadconv/{conv_id}`](#delete-loadconvconv_id) | Delete a conversation (full cleanup) |
| `GET` | [`/loadtemplate/`](#get-loadtemplate) | List all templates for the user |
| `DELETE` | [`/loadtemplate/{template_id}`](#delete-loadtemplatetemplate_id) | Delete a template |

---

## Endpoints

---

### `GET /` — Health Check

Check that the API server is running.

**Auth required:** No

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "AdapterAI API"
}
```

---

## Auth

---

### `POST /auth/signup`

Register a new user account. Automatically logs the user in and returns a JWT.

**Auth required:** No

**Request Body** `application/json`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username` | `string` | ✅ | Unique username |
| `email` | `string` | ✅ | Valid email address |
| `password` | `string` | ✅ | Password (max 72 characters) |

```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "s3cur3P@ss"
}
```

**Response `201 Created`**

```json
{
  "access_token": "<JWT>",
  "token_type": "bearer"
}
```

**Error Responses**

| Code | Reason |
|------|--------|
| `400 Bad Request` | Username or email already registered |
| `500 Internal Server Error` | Unexpected database error |

---

### `POST /auth/token`

OAuth2 password-flow login. Accepts `application/x-www-form-urlencoded` (standard form body). Compatible with tools like Swagger UI's **Authorize** button.

**Auth required:** No

**Request Body** `application/x-www-form-urlencoded`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username` | `string` | ✅ | Registered username |
| `password` | `string` | ✅ | Account password |

**Response `200 OK`**

```json
{
  "access_token": "<JWT>",
  "token_type": "bearer"
}
```

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Incorrect username or password |

---

### `POST /auth/login`

JSON-body alternative to `/auth/token`. Functionally identical — returns the same JWT. Easier to call from JavaScript clients.

**Auth required:** No

**Request Body** `application/json`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `username` | `string` | ✅ | Registered username |
| `password` | `string` | ✅ | Account password (max 72 chars) |

```json
{
  "username": "john_doe",
  "password": "s3cur3P@ss"
}
```

**Response `200 OK`**

```json
{
  "access_token": "<JWT>",
  "token_type": "bearer"
}
```

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Incorrect username or password |

---

## Chat

---

### `POST /chat/`

Send one user turn to the **MainAgent** LangGraph pipeline.

Supports optional file attachments. When a file is included:
1. The file is decoded from Base64 and uploaded to **Supabase Storage**.
2. A message row and an attachment row are recorded in the database.
3. The **RAG ingest pipeline** runs automatically — text is extracted, chunked, embedded, and upserted to **Pinecone**.
4. The MainAgent is invoked with `if_attachment=True` so it can retrieve relevant chunks during the conversation.

If the `conv_id` does not yet exist in the database, a new Conversation row is created automatically.

**Auth required:** Yes

**Request Body** `application/json`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `conv_id` | `string` (UUID) | ✅ | Conversation ID. Use a new UUID to start a fresh conversation. |
| `template_id` | `string` (UUID) | ✅ | Template that drives the agent's behaviour. |
| `user_prompt` | `string` | ✅ | The user's message text. |
| `attachment` | `object` | ❌ | Optional file attachment (see below). |
| `if_attachment` | `boolean` | ❌ | Set `true` if sending an attachment. Auto-set by the endpoint. |

**`attachment` Object**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file_name` | `string` | ✅ | Original filename, e.g. `"report.pdf"` |
| `mime_type` | `string` | ✅ | MIME type, e.g. `"application/pdf"` |
| `file_content_b64` | `string` | ✅ | Base64-encoded file bytes |

**Example — plain message**

```json
{
  "conv_id": "550e8400-e29b-41d4-a716-446655440000",
  "template_id": "a1b2c3d4-0000-0000-0000-000000000001",
  "user_prompt": "Summarise the key points from last meeting."
}
```

**Example — message with file**

```json
{
  "conv_id": "550e8400-e29b-41d4-a716-446655440000",
  "template_id": "a1b2c3d4-0000-0000-0000-000000000001",
  "user_prompt": "Analyse this document.",
  "attachment": {
    "file_name": "report.pdf",
    "mime_type": "application/pdf",
    "file_content_b64": "JVBERi0xLjQK..."
  }
}
```

**Response `200 OK`**

```json
{
  "conv_id": "550e8400-e29b-41d4-a716-446655440000",
  "response": "Here are the key points...",
  "attachment_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7"
}
```

> `attachment_id` is `null` when no file was uploaded.

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |
| `404 Not Found` | Authenticated user not found in database |
| `422 Unprocessable Entity` | Invalid Base64 in `file_content_b64` |
| `500 Internal Server Error` | Agent pipeline error or DB failure |
| `502 Bad Gateway` | Supabase Storage upload failed |

---

### `POST /tempchat/`

Send one user turn to the **TemplateCreation** LangGraph pipeline.

Used during the interactive template-building flow. The agent gathers requirements from the user across multiple turns. When it determines it has enough information, Phase 2 (template generation) is triggered automatically.

The `template_id` acts as the session key — all Redis and PostgreSQL state for this build is scoped to it.

**Auth required:** Yes

**Request Body** `application/json`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `template_id` | `string` (UUID) | ✅ | Unique identifier for the template being built. |
| `user_prompt` | `string` | ✅ | The user's message to the template-building agent. |

```json
{
  "template_id": "a1b2c3d4-0000-0000-0000-000000000001",
  "user_prompt": "I need a customer support agent for an e-commerce store."
}
```

**Response `200 OK`**

```json
{
  "template_id": "a1b2c3d4-0000-0000-0000-000000000001",
  "response": "Great! What tone should the agent use — formal or friendly?"
}
```

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |
| `500 Internal Server Error` | TemplateCreation pipeline error |

---

## Chat History

---

### `GET /loadchathistory/`

Fetch the complete message history for a conversation, ordered chronologically (oldest first).

Enforces ownership — only the user who owns the conversation may retrieve its history.

**Auth required:** Yes

**Query Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `conv_id` | `string` (UUID) | ✅ | The conversation to load history for. |

**Example Request**

```
GET /loadchathistory/?conv_id=550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <JWT>
```

**Response `200 OK`**

```json
{
  "conv_id": "550e8400-e29b-41d4-a716-446655440000",
  "messages": [
    {
      "message_id": "c1d2e3f4-...",
      "conv_id": "550e8400-...",
      "role": "user",
      "content": "Analyse this document.",
      "token_count": 4,
      "sequence_number": 1,
      "created_at": "2026-06-09T10:00:00Z"
    },
    {
      "message_id": "d2e3f4a5-...",
      "conv_id": "550e8400-...",
      "role": "assistant",
      "content": "Here are the key points...",
      "token_count": 120,
      "sequence_number": 2,
      "created_at": "2026-06-09T10:00:03Z"
    }
  ]
}
```

**`messages[]` Fields**

| Field | Type | Description |
|-------|------|-------------|
| `message_id` | `string` | UUID of the message row |
| `conv_id` | `string` | Parent conversation UUID |
| `role` | `string` | `"user"` or `"assistant"` |
| `content` | `string` | Full message text |
| `token_count` | `integer \| null` | Token count (if recorded) |
| `sequence_number` | `integer \| null` | Ordering index (1-based) |
| `created_at` | `datetime \| null` | UTC timestamp |

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |
| `403 Forbidden` | Conversation belongs to a different user |
| `404 Not Found` | Conversation does not exist |

---

## Conversations

---

### `GET /loadconv/`

List all conversations for the authenticated user, ordered by most-recent activity (`last_message_at DESC`).

**Auth required:** Yes

**Response `200 OK`**

```json
{
  "user_id": "usr-uuid-...",
  "conversations": [
    {
      "conv_id": "550e8400-...",
      "title": "Meeting summary",
      "template_id": "a1b2c3d4-...",
      "created_at": "2026-06-09T08:00:00Z",
      "last_message_at": "2026-06-09T10:05:00Z"
    }
  ]
}
```

**`conversations[]` Fields**

| Field | Type | Description |
|-------|------|-------------|
| `conv_id` | `string` | UUID of the conversation |
| `title` | `string \| null` | Auto-generated or user-set title |
| `template_id` | `string` | Template used for this conversation |
| `created_at` | `datetime \| null` | UTC creation timestamp |
| `last_message_at` | `datetime \| null` | UTC timestamp of the last message |

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |

---

### `DELETE /loadconv/{conv_id}`

Permanently and completely delete a conversation. This is a **destructive, irreversible** operation that removes data from three systems in sequence:

| Step | System | What is removed |
|------|--------|-----------------|
| 1 | **Pinecone** | All vectors whose metadata matches `(user_id, conv_id)` |
| 2 | **Supabase Storage** | All files attached to any message in this conversation |
| 3 | **PostgreSQL** | `attachments` rows → `messages` rows → `conversations` row (FK-safe order) |

Steps 1 and 2 are **best-effort** — if they fail, the error is logged and the endpoint still proceeds to clean up the database. This prevents orphaned DB rows in the event of an upstream outage.

**Auth required:** Yes

**Path Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `conv_id` | `string` (UUID) | ✅ | The conversation to delete. |

**Example Request**

```
DELETE /loadconv/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer <JWT>
```

**Response `200 OK`**

```json
{
  "conv_id": "550e8400-e29b-41d4-a716-446655440000",
  "deleted": true,
  "vector_store_cleaned": true,
  "supabase_files_deleted": 2,
  "supabase_errors": []
}
```

**Response Fields**

| Field | Type | Description |
|-------|------|-------------|
| `conv_id` | `string` | The deleted conversation UUID |
| `deleted` | `boolean` | Always `true` on a `200` response |
| `vector_store_cleaned` | `boolean` | `true` if Pinecone deletion succeeded |
| `supabase_files_deleted` | `integer` | Number of bucket files removed |
| `supabase_errors` | `string[]` | Non-empty if any Supabase file removal failed |

> [!WARNING]
> Pinecone delete-by-metadata filter requires a **paid Pinecone plan** or an index with filter-delete support. On free-tier indexes, `vector_store_cleaned` will be `false` and the error is logged, but the DB and Supabase cleanup still proceed normally.

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |
| `404 Not Found` | Conversation does not exist or belongs to another user |

---

## Templates

---

### `GET /loadtemplate/`

List all templates created by the authenticated user, ordered newest-first.

**Auth required:** Yes

**Response `200 OK`**

```json
{
  "user_id": "usr-uuid-...",
  "templates": [
    {
      "template_id": "a1b2c3d4-...",
      "name": "Customer Support Bot",
      "description": "Handles tier-1 support queries for an e-commerce store.",
      "created_at": "2026-06-08T09:00:00Z",
      "updated_at": "2026-06-08T09:30:00Z"
    }
  ]
}
```

**`templates[]` Fields**

| Field | Type | Description |
|-------|------|-------------|
| `template_id` | `string` | UUID of the template |
| `name` | `string` | Human-readable template name |
| `description` | `string \| null` | Short description of the template's purpose |
| `created_at` | `datetime \| null` | UTC creation timestamp |
| `updated_at` | `datetime \| null` | UTC last-update timestamp |

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |

---

### `DELETE /loadtemplate/{template_id}`

Permanently delete a template from the database.

Ownership is enforced — only the user who created the template (`created_by`) can delete it.

> [!NOTE]
> Deleting a template does **not** delete existing conversations that were started with it. To fully remove a conversation, use [`DELETE /loadconv/{conv_id}`](#delete-loadconvconv_id).

**Auth required:** Yes

**Path Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `template_id` | `string` (UUID) | ✅ | The template to delete. |

**Example Request**

```
DELETE /loadtemplate/a1b2c3d4-0000-0000-0000-000000000001
Authorization: Bearer <JWT>
```

**Response `200 OK`**

```json
{
  "template_id": "a1b2c3d4-0000-0000-0000-000000000001",
  "deleted": true
}
```

**Error Responses**

| Code | Reason |
|------|--------|
| `401 Unauthorized` | Missing or invalid JWT |
| `404 Not Found` | Template does not exist or belongs to another user |

---

## Data Models

### `TokenResponse`
```json
{ "access_token": "string", "token_type": "bearer" }
```

### `ChatRequest`
```json
{
  "conv_id": "string",
  "template_id": "string",
  "user_prompt": "string",
  "attachment": {
    "file_name": "string",
    "mime_type": "string",
    "file_content_b64": "string"
  } | null,
  "if_attachment": false
}
```

### `ChatResponse`
```json
{ "conv_id": "string", "response": "string", "attachment_id": "string | null" }
```

### `MessageRecord`
```json
{
  "message_id": "string",
  "conv_id": "string",
  "role": "user | assistant",
  "content": "string",
  "token_count": "integer | null",
  "sequence_number": "integer | null",
  "created_at": "datetime | null"
}
```

### `ConversationRecord`
```json
{
  "conv_id": "string",
  "title": "string | null",
  "template_id": "string",
  "created_at": "datetime | null",
  "last_message_at": "datetime | null"
}
```

### `TemplateRecord`
```json
{
  "template_id": "string",
  "name": "string",
  "description": "string | null",
  "created_at": "datetime | null",
  "updated_at": "datetime | null"
}
```

### `DeleteConversationResponse`
```json
{
  "conv_id": "string",
  "deleted": true,
  "vector_store_cleaned": "boolean",
  "supabase_files_deleted": "integer",
  "supabase_errors": ["string"]
}
```

### `DeleteTemplateResponse`
```json
{ "template_id": "string", "deleted": true }
```

---

## Error Format

All error responses follow FastAPI's standard format:

```json
{
  "detail": "Human-readable error message"
}
```

---

## Environment Variables

The API requires the following variables (loaded from `.env` in the project root):

| Variable | Used by | Purpose |
|----------|---------|---------|
| `POSTGRES_DSN` | `db.py` | PostgreSQL connection string |
| `JWT_SECRET` | `auth.py` | HMAC secret for signing JWTs |
| `SUPABASE_URL` | `supabase_storage.py` | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | `supabase_storage.py` | Supabase service-role key (bypasses RLS) |
| `SUPABASE_BUCKET` | `supabase_storage.py` | Target bucket name |
| `PINECONE_API_KEY` | `pinecone_client.py` | Pinecone API key |
| `PINECONE_INDEX` | `pinecone_client.py` | Pinecone index name (default: `adapterai-index`) |

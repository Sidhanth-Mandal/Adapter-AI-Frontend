# TempChat API — Structured MCQ Response

> Changes implemented to support interactive tick-mark MCQ UI in the template creation chat.

---

## Endpoint

```
POST /tempchat/
Authorization: Bearer <JWT>
```

### Request (unchanged)

```json
{
  "template_id": "uuid-string",
  "user_prompt": "I want a weather assistant"
}
```

---

## Response — New Shape

```json
{
  "template_id": "uuid-string",
  "preamble": "Great choice! Let me ask a few quick questions.",
  "questions": [
    {
      "question": "How should the assistant present the forecast?",
      "options": [
        { "label": "a", "text": "Structured table — neat rows for each day" },
        { "label": "b", "text": "Bullet points — quick and scannable" },
        { "label": "c", "text": "Conversational prose — like a friendly weatherperson" },
        { "label": "d", "text": "A mix of structured data + a short summary" },
        { "label": "custom", "text": "" }
      ]
    },
    {
      "question": "What unit system do you prefer?",
      "options": [
        { "label": "a", "text": "Celsius & km/h (metric)" },
        { "label": "b", "text": "Fahrenheit & mph (imperial)" },
        { "label": "c", "text": "Both displayed together" },
        { "label": "d", "text": "Let the assistant auto-detect from my location" },
        { "label": "custom", "text": "" }
      ]
    }
  ],
  "response": "<full raw text fallback — same as before>"
}
```

---

## Field Reference

| Field | Type | Always present? | Description |
|---|---|---|---|
| `template_id` | `string` | ✅ | Echoed from request |
| `preamble` | `string` | ✅ (may be `""`) | Prose acknowledgement before the questions. Render as normal chat text above the MCQ cards. |
| `questions` | `MCQQuestion[]` | ✅ (may be `[]`) | Parsed question blocks. See below. |
| `response` | `string` | ✅ | **Fallback** — full raw text (preamble + question blocks). Use this if `questions` is empty or you want a plain-text fallback. |

### `MCQQuestion`

| Field | Type | Description |
|---|---|---|
| `question` | `string` | The question text (markdown `**bold**` markers stripped) |
| `options` | `MCQOption[]` | Always **5 items**: `a`, `b`, `c`, `d`, `custom` |

### `MCQOption`

| Field | Type | Description |
|---|---|---|
| `label` | `string` | `"a"` \| `"b"` \| `"c"` \| `"d"` \| `"custom"` |
| `text` | `string` | Display text. **Always empty string `""` for `"custom"`** — the frontend should render this as a free-text input field. |

---

## Frontend Rendering Logic

```
if questions.length > 0:
    render preamble as plain text (chat bubble)
    for each question in questions:
        render question text as bold heading
        render options a–d as selectable MCQ tick cards
        render "custom" option as a text input field with placeholder
        
else:
    render response as plain text (chat bubble / closing message)
```

> [!IMPORTANT]
> The `custom` option always has `text: ""`. The frontend is responsible for:
> - Rendering it as a text input field (e.g. placeholder: "Type your own answer…")
> - Collecting whatever the user types there
> - Sending it back as part of `user_prompt` in the next request

---

## How User Selections Should Be Sent Back

The user's selections from the MCQ cards should be assembled into the `user_prompt` field of the next request. The recommended format is plain English, e.g.:

```
For "How should the assistant present the forecast?" I choose: b) Bullet points
For "What unit system do you prefer?" I choose: Both displayed together (my own answer)
```

> [!TIP]
> You can also send just the selected text values separated by newlines — the LLM will understand both formats naturally.

---

## Edge Cases

| Scenario | What `questions` contains | What to do |
|---|---|---|
| Normal turn (agent asks questions) | 1–4 `MCQQuestion` items | Render MCQ cards |
| Final turn (agent is satisfied, template saved) | `[]` empty | Render `response` as a closing plain-text bubble |
| Error / template already finalized | `[]` empty | Render `response` as error text |
| LLM formatting glitch (no `**bold**` found) | `[]` empty | Fall back to rendering full `response` text |

> [!NOTE]
> The `response` field is always present and always contains the full raw text — use it as a safe fallback renderer whenever `questions` is `[]`.

---

## What Changed in the Backend

| File | Change |
|---|---|
| `TemplateCreation/prompts/chatbot_system.txt` | LLM is now instructed to always output questions in strict `**Q?** a) b) c) d) __` format, max 4 per turn |
| `TemplateCreation/utils/extraction.py` | Added `parse_mcq_questions()` and `extract_preamble()` helpers |
| `apis/schemas.py` | Added `MCQOption`, `MCQQuestion` models; expanded `TempChatResponse` with `preamble` and `questions` fields |
| `apis/routers/tempchat_router.py` | Calls the new parsers and populates the new response fields |

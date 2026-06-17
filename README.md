# AdapterAI Frontend

A Claude-inspired no-code AI assistant platform built with Next.js 14 + TypeScript.

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript** (strict mode)
- **Tailwind CSS v3**
- **next-themes** for light/dark mode
- **react-markdown** + remark-gfm + rehype-highlight for message rendering
- **highlight.js** for code syntax highlighting
- **lucide-react** for icons

## Project Structure

```
app/
├── (auth)/login/          # Login page
├── (auth)/signup/         # Signup page
├── chat/                  # New chat (template selection)
├── chat/[convId]/         # Active conversation
├── templates/             # Templates gallery
└── templates/new/         # Template builder (wizard)

components/
├── layout/                # Sidebar, ThemeToggle, SidebarConvItem
├── chat/                  # ChatWindow, MessageBubble, ChatInput, TemplateSelector, TypingIndicator
└── templates/             # TemplateCard, TemplateBuilderChat, TemplateBuildingStatus

lib/
├── api.ts                 # Typed API client (all endpoints)
├── auth.ts                # JWT localStorage helpers
└── utils.ts               # cn(), formatDate(), formatRelativeTime(), truncate(), templateColor()

hooks/
├── useAuth.ts             # Route protection hook
├── useConversations.ts    # Conversations list + grouped by date
└── useTemplates.ts        # Templates list + delete

contexts/
├── AuthContext.tsx         # Login/logout state
└── SidebarContext.tsx      # Mobile sidebar open/close

types/index.ts             # All shared TypeScript types
```

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.local.example .env.local
   # Edit NEXT_PUBLIC_API_URL to point to your backend
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Open** [http://localhost:3000](http://localhost:3000)

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API base URL |

## API Endpoints Used

| Method | Path | Description |
|---|---|---|
| POST | `/signup/` | Create account |
| POST | `/login/` | Get JWT token (form-encoded) |
| POST | `/chat/` | Send a chat message |
| POST | `/tempchat/` | Template builder message |
| GET | `/loadchat/?conv_id=` | Load conversation history |
| GET | `/loadconv/` | List all conversations |
| DELETE | `/deleteconv/?conv_id=` | Delete conversation |
| GET | `/loadtemplate/` | List all templates |
| DELETE | `/deletetemplate/?template_id=` | Delete template |

## Design System

Colors, typography, and spacing closely mirror Claude.ai:
- Warm off-white sidebar (`#F5F4EF`)
- Accent color: `#D97757` (warm orange-red)
- Max chat width: 720px centered
- Inter font, 15px body, JetBrains Mono for code

Full light and dark mode support via CSS custom properties + `next-themes`.

## Key UX Patterns

- **Optimistic sends**: user message appears instantly; typing indicator shown while awaiting response
- **Template builder polling**: polls `GET /loadtemplate/` every 5s (max 20 attempts / 100s) after 3rd message to detect build completion
- **JWT auth**: stored in `localStorage` under `adapterai_token`, read fresh before each API call
- **conv_id generation**: `crypto.randomUUID()` on client; backend creates the DB row on first message
- **File attachments**: `FileReader.readAsDataURL()` → strip prefix → send as base64
- **Markdown rendering**: assistant messages rendered with `react-markdown` + remark-gfm + rehype-highlight; code blocks have a language label + copy button

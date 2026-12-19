# Jury — Full-Stack AI Chatbot

A ChatGPT-like full-stack AI chatbot web application (**Jury**), built following the **MyAI Complete Implementation Guide**. Designed with a **zero-cost mock-first approach** so it works out of the box locally and as a live demo on **GitHub Pages**, while also providing a complete **Node.js + Express + MongoDB + AI API** backend.

## Features

- **ChatGPT-like Responsive UI**: Collapsible sidebar, mobile drawer, empty-state starter prompts, auto-resizing multiline composer, dark & light themes.
- **Progressive Streaming**: Responses stream smoothly token-by-token (SSE on the backend, simulated streaming in standalone demo mode).
- **Rich Markdown Rendering**: Headings, bold/italic, lists, tables, blockquotes, links, and fenced code blocks with one-click copy.
- **Chat History & Context**: Create, reopen, search, rename, and delete conversations; bounded message history sent to the AI provider.
- **Authentication & Ownership Checks**: Registration, login, logout, bcrypt password hashing, JWT in HTTP-only cookies (plus Bearer header support), rate limiting, and strict per-user ownership enforcement.
- **Zero-Cost Mock AI & Real Provider Layer**: `backend/services/aiService.js` cleanly separates the `mock` provider from any OpenAI-compatible API (`OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`).
- **MongoDB Atlas + In-Memory Fallback**: Full Mongoose schemas & indexes (`users`, `conversations`, `messages`, `usage`, `feedback`). If `MONGODB_URI` is not set, the server automatically uses an in-memory store for easy local testing.
- **Document & Image Attachments**: Client-side file type/size validation; text extraction for `.txt`, `.md`, `.csv`, and `.json` files in chat context.
- **Voice Support**: Optional browser Speech-to-Text input and Text-to-Speech read-aloud controls where supported.
- **Usage & Feedback**: Per-message thumbs up/down feedback and per-user token usage tracking.

## Project Structure

```text
MyAI/
├── .github/workflows/deploy.yml   # Auto-deploy frontend to GitHub Pages
├── .gitignore
├── README.md
├── frontend/                      # React + Vite application
│   ├── src/
│   │   ├── components/            # Sidebar, ChatWindow, MessageBubble, MessageInput, TypingIndicator, UserMenu
│   │   ├── context/               # AuthContext
│   │   ├── pages/                 # Home, Login, Register, Settings
│   │   ├── services/              # api.js, mockChatService.js
│   │   └── utils/                 # markdown renderer helpers
│   └── package.json
└── backend/                       # Node.js + Express API
    ├── config/                    # database.js
    ├── controllers/               # authController.js, chatController.js, conversationController.js
    ├── middleware/                # authMiddleware.js, errorMiddleware.js, rateLimitMiddleware.js
    ├── models/                    # User.js, Conversation.js, Message.js, Usage.js, Feedback.js
    ├── routes/                    # authRoutes.js, chatRoutes.js, conversationRoutes.js
    ├── services/                  # aiService.js, conversationService.js, storeService.js
    ├── utils/                     # validators.js
    ├── .env.example
    ├── server.js
    └── package.json
```

## Quick Start (Local Development)

### 1. Start the Backend

```powershell
cd backend
npm install
copy .env.example .env
npm run dev
```

Verify the health endpoint at `http://localhost:5000/api/health`:

```json
{
  "success": true,
  "status": "healthy",
  "application": "Jury",
  "message": "Backend is running successfully"
}
```

### 2. Start the Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API Endpoints

| Method + Route | Purpose |
| :--- | :--- |
| `GET /api/health` | Health check |
| `POST /api/auth/register` | Create account |
| `POST /api/auth/login` | Authenticate user |
| `POST /api/auth/logout` | End session |
| `GET /api/auth/me` | Get current user profile |
| `GET /api/conversations` | List current user's conversations |
| `POST /api/conversations` | Create conversation |
| `GET /api/conversations/:id` | Get an owned conversation with messages |
| `PATCH /api/conversations/:id` | Rename conversation |
| `DELETE /api/conversations/:id` | Delete an owned conversation |
| `POST /api/chat/message` | Send prompt and receive AI response |
| `POST /api/chat/stream` | Stream AI response (SSE) |
| `POST /api/chat/feedback` | Submit thumbs up/down feedback |
| `GET /api/chat/usage` | View current user's usage summary |

## Enabling a Real AI Provider or MongoDB Atlas

Edit `backend/.env` (never commit `.env` to Git):

```env
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=your-long-random-secret
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/myai
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

## Hosting on GitHub Pages

1. Push this repository to GitHub (`main` branch).
2. In your GitHub repo, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` builds `frontend/` and publishes it to `https://<username>.github.io/<repo-name>/`.
4. Without `VITE_API_URL` configured, the hosted frontend runs cleanly in **Standalone Demo (Mock AI)** mode using `localStorage` for chat history. To connect it to a deployed backend (e.g. Render, Railway, or Fly.io), add a repository variable named `VITE_API_URL` pointing to your API origin and set `CLIENT_URL` on the backend to your GitHub Pages origin.

## Security Notes

- Never expose AI provider API keys in frontend code.
- Always keep `.env` out of Git (`.gitignore` already excludes it).
- Every conversation, message, and feedback query is scoped to the authenticated user on the backend.

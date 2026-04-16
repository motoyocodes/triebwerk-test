# Triebwerk Support Ticket API

A Node.js/Express REST API for managing support issues. Users report issues, which are automatically assigned to available support agents.

---

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express 5
- **Database**: SQLite via Prisma ORM + libSQL adapter
- **Validation**: Zod

---

## Project Structure

```
src/
├── index.ts                  # App entry point — registers routes & middleware
├── routes/
│   ├── users.ts              # POST/GET /users
│   ├── issues.ts             # POST/GET /issues, POST /issues/:id/resolve
│   └── agents.ts             # POST/GET /agents
├── components/
│   └── assignIssuesLogic.ts  # Auto-assignment logic (iterative, race-safe)
├── middleware/
│   └── errorHandler.ts       # Centralized error handler
├── schemas/
│   └── index.ts              # Zod validation schemas
└── lib/
    ├── prisma.ts             # Prisma client singleton
    └── AppError.ts           # Custom error class with HTTP status codes
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

The default `.env` uses a local SQLite file — no extra setup needed for development:

```env
DATABASE_URL="file:./dev.db"
PORT=3000
```

### 3. Set up the database

```bash
npx prisma migrate dev
```

This creates `dev.db` and applies all migrations.

### 4. Start the dev server

```bash
npm run dev
```

You should see:
```
[server]: Running at http://localhost:3000
```

---

## API Reference

Base URL: `http://localhost:3000`

### Users

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/users` | `{ name, email }` | Create a user |
| `GET` | `/users` | — | List all users |
| `GET` | `/users/:id` | — | Get user + their issues |

### Issues

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/issues` | `{ description, userId }` | Create issue (auto-assigns to free agent) |
| `GET` | `/issues` | — | List issues (paginated) |
| `GET` | `/issues?limit=10&cursor=5` | — | Paginated list |
| `GET` | `/issues/:id` | — | Get single issue |
| `POST` | `/issues/:id/resolve` | — | Resolve issue (frees the agent) |

### Agents

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/agents` | `{ name }` | Create a support agent |
| `GET` | `/agents` | — | List all agents |
| `GET` | `/agents/:id` | — | Get agent + their issues |

---

## Testing the API

Run these requests **in order** using Postman, curl, or the VS Code REST Client extension.

### Step 1 — Create a support agent

```http
POST http://localhost:3000/agents
Content-Type: application/json

{ "name": "Agent Sarah" }
```

### Step 2 — Create a user

```http
POST http://localhost:3000/users
Content-Type: application/json

{ "name": "Alice Chen", "email": "alice@example.com" }
```

### Step 3 — Report an issue

```http
POST http://localhost:3000/issues
Content-Type: application/json

{ "description": "Login page crashes on mobile", "userId": 1 }
```

> The issue will be automatically assigned to Agent Sarah (`status: "ASSIGNED"`).

### Step 4 — Create a second issue (no free agent)

```http
POST http://localhost:3000/issues
Content-Type: application/json

{ "description": "Payment fails at checkout", "userId": 1 }
```

> Agent Sarah is busy, so this stays `PENDING`.

### Step 5 — Resolve the first issue

```http
POST http://localhost:3000/issues/1/resolve
```

> Agent Sarah is freed. The pending issue auto-assigns to her immediately.

### Step 6 — Verify

```http
GET http://localhost:3000/issues
GET http://localhost:3000/agents/1
GET http://localhost:3000/users/1
```

---

## Validation Errors

All `POST` endpoints return structured errors on bad input:

```json
{
  "error": "Validation failed",
  "errors": [
    { "field": "email", "message": "email must be a valid email address" }
  ]
}
```

Common error responses:

| Scenario | Status |
|----------|--------|
| Missing / invalid field | `400` |
| User/issue/agent not found | `404` |
| Duplicate email | `409` |
| Issue not assigned (can't resolve) | `404` |
| Server/DB error | `500` |

---

## Database Commands

| Command | Description |
|---------|-------------|
| `npx prisma migrate dev` | Apply migrations + regenerate client |
| `npx prisma migrate reset --force` | Wipe DB and start fresh |
| `npx prisma generate` | Regenerate client after schema changes |
| `npx prisma studio` | Open visual DB browser |

---

## Future Improvements

### Authentication & Authorization
Currently there is no login system. The next step would be to add JWT-based authentication — users receive a token on login and pass it as a `Bearer` header on subsequent requests. Route-level middleware would then verify the token and attach `req.user`, removing the need to send `userId` in the issue body.

### Issue Priority & Categories
Issues are currently treated as equal. Adding a `priority` field (`LOW | MEDIUM | HIGH | CRITICAL`) and a `category` field (e.g. `BILLING`, `TECHNICAL`, `ACCOUNT`) would allow the assignment logic to route high-priority issues to the most experienced agent, and filter/sort the list endpoint by both fields.

### Smarter Agent Assignment
The current logic picks whichever free agent comes first. A better approach would be **least-loaded assignment** — assign to the agent with the fewest open issues — or **skill-based routing** where agents have tags that match issue categories.

### Issue Comments / Activity Log
A `Comment` model linked to `Issue` and `User` would let users and agents communicate on a ticket. An `IssueEvent` audit log (e.g. `CREATED`, `ASSIGNED`, `COMMENTED`, `RESOLVED`) would give a full history of what happened and when.

### Real-time Notifications
When an issue is assigned or resolved, the relevant user or agent currently has no way to know without polling. Adding WebSocket support (e.g. via `socket.io`) or Server-Sent Events would push updates to connected clients instantly.

### Email Notifications
Integrate a mail provider (e.g. Resend, SendGrid) to email users when their issue is assigned and agents when a new issue lands in their queue.

### Rate Limiting
Add `express-rate-limit` middleware to protect public endpoints (especially `POST /users` and `POST /issues`) from abuse — e.g. max 20 requests per minute per IP.

### Migrate to PostgreSQL
SQLite is fine for development but a production deployment should use **PostgreSQL** (e.g. via Supabase or Railway). The Prisma schema and adapter only need minor changes — the application code stays the same.

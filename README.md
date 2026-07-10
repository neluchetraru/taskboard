# taskboard — a kanban board with drag & drop

A mini-Trello: three columns, drag-and-drop cards, due dates, and per-user boards behind JWT auth.

**📋 Live:** [taskboard.ionchetraru.me](https://taskboard.ionchetraru.me)

Started years ago as a REST-API course project; since reworked into a full product — TypeScript on both sides, a React drag-and-drop frontend, and a hardened API.

## Features

- **Kanban board** — To do / In progress / Done, with drag-and-drop between and within columns (`@dnd-kit`)
- **Ordering that scales** — card positions use fractional ranking (midpoint-of-neighbors), so a drag is a single `PATCH`, never a bulk reorder
- **Due dates** — with overdue highlighting
- **JWT auth with real logout** — tokens are kept in a server-side allowlist, so logout (and logout-everywhere) actually revokes them
- **Avatars** — uploaded, resized with `sharp`, stored in MongoDB
- **Rate limiting** on auth endpoints, plus optimistic UI updates on every board action

## Architecture

```
├── server/     Express + Mongoose (MongoDB) + JWT — TypeScript, ESM
└── frontend/   React 18 + Vite + Tailwind v4 + @dnd-kit
```

In production the Express server serves the built frontend and the API from one port. The API lives under `/api/*`:

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/users` | Register (returns JWT) |
| POST | `/api/users/login` / `/api/users/logout` / `/api/users/logoutAll` | Session management |
| GET / PATCH / DELETE | `/api/users/me` | Profile |
| POST / DELETE | `/api/users/me/avatar` | Avatar upload/remove |
| POST / GET | `/api/tasks` | Create / list tasks |
| GET / PATCH / DELETE | `/api/tasks/:id` | Single task (owner-scoped) |

Every task query is scoped to the authenticated owner — there is no way to read or mutate another user's board.

## Running locally

You need MongoDB (e.g. `docker run -d -p 27017:27017 mongo:7`).

```bash
git clone https://github.com/neluchetraru/taskboard.git && cd taskboard
npm install
cp .env.sample server/.env   # or export the vars
npm run dev                  # API on :3000
npm run dev:client           # in a second terminal — Vite on :5173, proxies /api to :3000
```

### Environment variables

| Variable | Description |
|----------|-------------|
| `PORT` | HTTP port (default 3000) |
| `MONGODB_URL` | MongoDB connection string |
| `JWT_SECRET` | Token signing secret — `openssl rand -base64 32` |

### Tests

Integration tests (vitest + supertest) run against a real MongoDB:

```bash
docker run -d -p 27018:27017 mongo:7
npm test
```

## Deployment

Runs on a Hetzner VPS with [Coolify](https://coolify.io/):

- MongoDB resource + this repo as a Nixpacks app
- Build `npm run build`, start `npm start`
- Env vars above, with the internal MongoDB URL

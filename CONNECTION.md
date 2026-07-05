# Connecting Frontend & Backend

This workspace contains two apps that work together:

| App | Path | Dev URL |
|-----|------|---------|
| **Backend** | `cursor-challenge-backend/` | http://localhost:3000 |
| **Frontend** | `cursor-challenge-frontend/` | http://localhost:5173 |

The frontend proxies `/api` → `http://localhost:3000` during development (see `vite.config.ts`).

---

## 1. Backend setup

```bash
cd cursor-challenge-backend
cp .env.example .env   # or use the .env already created locally
npm install
```

Apply the database migration in **Supabase SQL Editor**:

```
supabase/migrations/20260705100000_initial_schema.sql
```

Enable **Phone** auth in Supabase → Authentication → Providers.

Start the API:

```bash
npm run dev
```

Health check: http://localhost:3000/api/v1/health

### Backend environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | HTTP port (default `3000`) |
| `NODE_ENV` | No | `development` / `production` |
| `CRON_TZ` | No | Cron timezone (default `Africa/Kigali`) |
| `SUPABASE_URL` | **Yes** | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | Service role key (server only) |
| `SUPABASE_JWT_SECRET` | **Yes** | JWT secret for verifying phone-auth tokens |
| `FIREBASE_PROJECT_ID` | **Yes** | Firebase project for FCM push |
| `FIREBASE_CLIENT_EMAIL` | **Yes** | Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | **Yes** | Firebase private key (use `\n` for newlines) |
| `RESEND_API_KEY` | **Yes** | Resend email API key |
| `RESEND_FROM_EMAIL` | **Yes** | Verified sender address |
| `AFRICASTALKING_API_KEY` | When SMS on | Africa's Talking API key |
| `AFRICASTALKING_USERNAME` | No | AT username (default `sandbox`) |
| `AFRICASTALKING_SENDER_ID` | When SMS on | SMS sender ID |
| `AFRICASTALKING_ENABLED` | No | `true` to enable SMS |
| `NOTIFICATION_SMS_FALLBACK` | No | SMS fallback flag |

Full details: `cursor-challenge-backend/docs/ENVIRONMENT.md`

---

## 2. Frontend setup

```bash
cd cursor-challenge-frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173

### Frontend environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | **Yes** (live mode) | Same Supabase project URL as backend |
| `VITE_SUPABASE_ANON_KEY` | **Yes** (live mode) | Supabase **anon public** key (NOT service role) |
| `VITE_API_BASE_URL` | No | Defaults to `/api/v1` (Vite proxy) |
| `VITE_USE_MOCK_AUTH` | No | Set `true` for demo email/password without Supabase |

**Get the anon key:** Supabase Dashboard → Project Settings → API → `anon` `public` key.

> The upstream [tom-cruiser/cursor-challenge-frontend](https://github.com/tom-cruiser/cursor-challenge-frontend) repo does not yet publish a `.env.example`; use the local `cursor-challenge-frontend/.env.example` in this workspace.

---

## 3. Auth flow (live mode)

Both apps share one Supabase project for **phone OTP** authentication.

1. **Parent register:** phone OTP → `PATCH /api/v1/user/profile`
2. **Hospital register:** phone OTP → `POST /api/v1/hospital/signup`
3. **Login:** phone OTP → backend validates JWT on every request

Frontend role mapping:

| Frontend UI | Backend role |
|-------------|--------------|
| Parent | `parent` |
| Hospital admin | `hospital` |

**Mock mode:** If Supabase env vars are missing or `VITE_USE_MOCK_AUTH=true`, the frontend uses local demo email/password auth and mock data (no backend required).

---

## 4. Run both together

Terminal 1 — backend:

```bash
cd cursor-challenge-backend && npm run dev
```

Terminal 2 — frontend:

```bash
cd cursor-challenge-frontend && npm run dev
```

Verify:

- Backend: `curl http://localhost:3000/api/v1/health`
- Frontend: open http://localhost:5173, register/sign in with phone OTP

---

## 5. API routes used by the frontend

| Feature | Endpoint |
|---------|----------|
| Parent profile | `GET/PATCH /user/profile` |
| Children | `GET/POST /user/children` |
| Timeline | `GET /user/children/:id/timeline` |
| Mark dose complete | `PATCH /user/timeline/:itemId` |
| Nearby hospitals | `GET /user/hospitals/nearby` |
| Preferred hospital | `PATCH /user/children/:id/preferred-hospital` |
| Hospital stats | `GET /hospital/stats` |
| Hospital vaccines | `GET/POST /hospital/vaccines` |
| Overdue children | `GET /hospital/overdue` |

Full API reference: `cursor-challenge-backend/docs/API.md`

---

## 6. Build & verify

```bash
# Backend
cd cursor-challenge-backend && npm run check

# Frontend
cd cursor-challenge-frontend && npm run build
```

---

## Security notes

- **Never commit `.env` files** — both repos ignore them via `.gitignore`
- Use the **anon** key in the frontend, never the **service role** key
- Rotate any credentials that were shared in chat or committed by mistake

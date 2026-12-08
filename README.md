# 🌸 Sakura Personal Portfolio - Web Edition

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748)
![License](https://img.shields.io/badge/License-MIT-green)

> A dynamic, multilingual personal portfolio platform with a NextAuth-protected Admin Dashboard, Ema Wishing Guestbook, Contact Form (reCAPTCHA + SMTP), and Dual-Core Gemini AI Assistant, built with Next.js App Router.

---

## ✨ Core Features

- **🌍 Multilingual (EN / VI / JP)** across homepage, blog, FAQ, guestbook, and AI chatbot
- **🛠 Dynamic CMS Admin (`/admin`)**: manage Hero, About, Profile, Career, Skills, Experience, Contact, FAQ, AI Brain Config, Markdown Blog/Projects, Guestbook Moderation, and Visit/Chat Analytics
- **🤖 Dual-Core AI Chatbot (`/api/chat`)**: multi-turn conversation history via Gemini API with model fallback and server-side chat logging
- **🎋 Ema Guestbook (`/guestbook`)**: interactive 7×10 wooden wishing rack backed by PostgreSQL with server validation & admin moderation
- **✉️ Direct Contact Form (`/faq`, `/api/contact`)**: protected by Google reCAPTCHA v2, IP rate limiting, single-email validation, and strict attachment allowlist with **magic-byte verification** (max 4 MB)
- **📱 PWA Support**: web manifest, app icons, and lightweight Service Worker (`/sw.js`) compatible with Next.js 16 Turbopack

---

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| Language | TypeScript (Strict) |
| Framework | Next.js 16 (App Router) + React 19 |
| Animation | Framer Motion |
| Auth | NextAuth v4 (JWT) + `bcrypt` |
| Database | PostgreSQL + Prisma ORM |
| AI | `@google/genai` (Gemini API, 4-model fallback) |
| Email | Nodemailer + Google reCAPTCHA v2 |
| Deployment | Vercel |

---

## ⚙ Installation & Setup

### Prerequisites
- Node.js `>= 20.9.0`
- PostgreSQL database

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in real secrets (never commit `.env`):
```bash
cp .env.example .env
```

Required variables:
- `POSTGRES_PRISMA_URL` — pooled PostgreSQL connection URL
- `POSTGRES_URL_NON_POOLING` — direct PostgreSQL connection URL (for schema pushes/migrations)
- `NEXTAUTH_SECRET` — strong random secret (`openssl rand -base64 32`)
- `NEXTAUTH_URL` — canonical site URL (e.g. `http://localhost:3000` or `https://your-domain.com`)
- `GEMINI_API_KEY` — Google Gemini API key
- `EMAIL_USER` / `EMAIL_PASS` — Gmail address and 16-char App Password
- `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET_KEY` — Google reCAPTCHA v2 keys

Optional variables:
- `API_ADMIN_TOKEN` — strong token (`>= 32` chars) to authorize `Authorization: Bearer <token>` on admin REST endpoints (e.g. Android admin client)
- `ALLOWED_CORS_ORIGINS` — comma-separated origins allowed for cross-origin admin API calls
- `NEXT_IMAGE_DOMAINS` — comma-separated extra HTTPS hostnames allowed in `next/image`

### 3. Push Prisma schema & seed Admin account
```bash
npx prisma generate
npx prisma db push
```

Create/update the Admin account securely via environment variables (password must be at least 12 characters):
```bash
# PowerShell
$env:ADMIN_USERNAME="admin"
$env:ADMIN_PASSWORD="YourStrongPasswordHere!"
node seed-admin.js
```

### 4. Run development server
```bash
npm run dev
```

---

## 🌐 REST API Overview

| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/api/posts` | `GET` | Public | List all posts (ordered newest first) |
| `/api/posts` | `POST`, `PUT`, `DELETE` | **Admin only** | Create, update, or delete posts (explicit field allowlist) |
| `/api/sections?key=<key>` | `GET` | Public (`ai_config` is **Admin only**) | Fetch allowlisted page section |
| `/api/sections` | `POST` | **Admin only** | Upsert page section with URL sanitization |
| `/api/chat` | `POST` | Public (rate-limited) | Multi-turn Gemini AI assistant + server-side log |
| `/api/contact` | `POST` | Public (reCAPTCHA + rate-limited) | Send email with validated attachment (max 4 MB) |

Admin endpoints accept either an authenticated NextAuth session cookie or `Authorization: Bearer <API_ADMIN_TOKEN>`.

---

## 🔐 Security Controls

- NextAuth v4 JWT sessions (12-hour TTL), mandatory `NEXTAUTH_SECRET` (no hardcoded fallback), timing-equalized `bcrypt` password verification, and login brute-force rate limiting
- All mutating endpoints and Server Actions require verified admin authentication and strict input/URL validation
- Private sections (`ai_config`) are blocked from public endpoints and stripped from SSR homepage payloads
- Security headers configured in `next.config.ts`: `Content-Security-Policy`, `Strict-Transport-Security` (production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`
- Explicit `images.remotePatterns` allowlist (`dangerouslyAllowSVG: false`)
- Note: built-in rate limiting is in-memory per server instance; for globally shared limits on serverless deployments (e.g. Vercel), pair with Upstash Redis or Vercel WAF.

---

## 👤 Author

**Vũ Trí Dũng**  
GitHub: https://github.com/VuTriDung1123  
Email: dungvutri25@gmail.com

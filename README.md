# 🎯 Job Hunt Automation App

A full-stack, 100% free job hunt automation app that parses your resume, searches for matching jobs daily across **Bangalore** and **Noida**, and sends real-time notifications when new jobs are found.

## ✨ Features

- 📄 **Resume Parsing** — Drag-and-drop PDF upload, parsed entirely in your browser with PDF.js
- 🔍 **Dual Job Search** — Adzuna + JSearch APIs running in parallel
- 📅 **3-Day Filter** — Only jobs posted in the last 3 days
- 🤖 **Daily Automation** — Vercel Cron fires at 8:00 AM IST every day
- 🎯 **Match Scoring** — Keyword-based 0–100% skill matching
- 📧 **Email Digest** — Beautiful HTML email via Resend (free tier)
- 🔔 **Browser Push** — Instant Web Push notifications via VAPID
- 💼 **Job Tracking** — Save / Applied / Dismissed status per job
- 🔐 **Auth** — Supabase Magic Link + Google OAuth, zero config

---

## 🛠️ Tech Stack

| Layer         | Technology                        | Why                          |
|---------------|-----------------------------------|------------------------------|
| Frontend      | Next.js 14 (App Router)          | Free on Vercel               |
| Backend       | Next.js API Routes + Vercel Cron | Free serverless functions    |
| Database      | Supabase (PostgreSQL)            | Free tier, 500 MB            |
| Auth          | Supabase Auth                    | Magic Link + Google OAuth    |
| Job Search    | Adzuna + JSearch (RapidAPI)      | Both have free plans         |
| Resume Parse  | PDF.js (client-side)             | No API cost, fully private   |
| Email         | Resend                           | 100 emails/day free          |
| Push          | Web Push API (VAPID)             | Free, browser-native         |
| Deployment    | Vercel Hobby Plan                | Free                         |

---

## 🚀 Setup Guide

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/job-hunt-app.git
cd job-hunt-app
npm install
```

### 2. Supabase Setup

1. Go to [supabase.com](https://supabase.com) → New project (free)
2. In the SQL Editor, run the entire contents of **`supabase-schema.sql`**
3. Go to **Authentication → Providers** → enable **Google** (add Client ID + Secret from Google Cloud Console)
4. Copy your project URL and keys from **Settings → API**

### 3. Adzuna API

1. Register at [developer.adzuna.com](https://developer.adzuna.com/)
2. Create an app → get **App ID** and **API Key**
3. Free tier: 250 requests/month (enough for daily cron across 2 locations)

### 4. JSearch via RapidAPI

1. Go to [rapidapi.com](https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch)
2. Subscribe to the **Basic (free)** plan — 200 requests/month
3. Copy your **RapidAPI Key**

### 5. Resend Email

1. Register at [resend.com](https://resend.com) → free (100 emails/day)
2. Add & verify your domain (or use their test domain for dev)
3. Create an API key

### 6. Web Push VAPID Keys

Generate VAPID keys (one-time setup):
```bash
npx web-push generate-vapid-keys
```
Copy the public and private keys.

### 7. Environment Variables

Copy `.env.example` to `.env.local` and fill in all values:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...

ADZUNA_APP_ID=your-app-id
ADZUNA_API_KEY=your-api-key

JSEARCH_RAPIDAPI_KEY=your-rapidapi-key

RESEND_API_KEY=re_xxxx
RESEND_FROM_EMAIL=noreply@yourdomain.com

NEXT_PUBLIC_VAPID_PUBLIC_KEY=BKxxxxxxx...
VAPID_PRIVATE_KEY=xxxxxxx...
VAPID_SUBJECT=mailto:you@yourdomain.com

CRON_SECRET=a-random-string-at-least-32-chars

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 8. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deploy to Vercel

### One-click deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/job-hunt-app)

### Manual deploy

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set all environment variables in Vercel dashboard:
# Settings → Environment Variables
# (copy from your .env.local)

# Update NEXT_PUBLIC_APP_URL to your Vercel URL
```

### Cron Job

`vercel.json` is already configured:
```json
{
  "crons": [{
    "path": "/api/cron-job-search",
    "schedule": "30 2 * * *"
  }]
}
```
`30 2 * * *` = **8:00 AM IST** (UTC+5:30 = 02:30 UTC)

The cron is protected by `Authorization: Bearer CRON_SECRET` header which Vercel automatically sends.

---

## 📁 Project Structure

```
job-hunt-app/
├── app/
│   ├── page.tsx                    # Landing / Dashboard
│   ├── layout.tsx                  # Root layout + nav
│   ├── globals.css                 # Global styles
│   ├── auth/
│   │   ├── login/page.tsx          # Magic Link + Google login
│   │   └── callback/route.ts       # OAuth callback handler
│   ├── resume/page.tsx             # Resume upload & parsing
│   ├── jobs/page.tsx               # Job listings feed
│   ├── settings/page.tsx           # Notification settings
│   └── api/
│       ├── parse-resume/route.ts   # Save parsed resume to DB
│       ├── search-jobs/route.ts    # Manual job search trigger
│       ├── cron-job-search/route.ts # Vercel Cron daily search
│       ├── notify/route.ts         # Push subscription management
│       └── user-jobs/[id]/route.ts # Update job status
├── components/
│   ├── NavBar.tsx                  # Top navigation
│   ├── ResumeUploader.tsx          # Drag-and-drop PDF uploader
│   ├── JobCard.tsx                 # Job listing card
│   ├── FilterPanel.tsx             # Job filter sidebar
│   ├── NotificationBanner.tsx      # Push permission prompt
│   └── ServiceWorkerRegistrar.tsx  # SW registration
├── lib/
│   ├── supabase.ts                 # DB client (browser + server + admin)
│   ├── adzuna.ts                   # Adzuna API wrapper
│   ├── jsearch.ts                  # JSearch API wrapper
│   ├── resumeParser.ts             # PDF.js keyword extractor
│   ├── matchScore.ts               # Resume-job keyword matching
│   └── notifications.ts            # Resend email + Web Push
├── public/
│   ├── sw.js                       # Service Worker
│   └── manifest.json               # PWA manifest
├── middleware.ts                   # Auth-protected route guard
├── supabase-schema.sql             # Run once in Supabase SQL editor
├── vercel.json                     # Cron config
├── .env.example                    # Template (safe to commit)
└── .env.local                      # Real secrets (git-ignored)
```

---

## 🔒 Security Notes

- `SUPABASE_SERVICE_ROLE_KEY` and `VAPID_PRIVATE_KEY` are **server-only** — never expose to the client
- The cron endpoint at `/api/cron-job-search` is protected by `CRON_SECRET`
- All user data in Supabase is protected by **Row Level Security** policies
- PDF parsing happens **entirely in the browser** — your resume never touches any server except your own Supabase

---

## 💡 Free Tier Limits Summary

| Service    | Free Limit                  | Our Usage              |
|------------|-----------------------------|------------------------|
| Supabase   | 500 MB DB, 50k auth users   | Well within limits     |
| Adzuna     | 250 req/month               | ~60/month (2 locations × daily) |
| JSearch    | 200 req/month               | ~60/month              |
| Resend     | 100 emails/day              | 1 per active user/day  |
| Vercel     | 100 GB bandwidth, hobby cron| Well within limits     |
| Web Push   | Free (browser-native)       | No limits              |

---

## 🤝 Contributing

Pull requests welcome! Please open an issue first to discuss major changes.

## 📄 License

MIT

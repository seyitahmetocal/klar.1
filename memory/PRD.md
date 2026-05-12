# Klar — German Learning for Turkish Speakers (PRD)

## Original Problem Statement
"Bana bir duolingo benzeri türkler için Almanca öğrenme uygulaması yap."

## Architecture
- **Backend**: FastAPI + MongoDB (motor). JWT Bearer auth (no cookies relied on).
- **Frontend**: React + Tailwind, mobile-first (max-w-md), neo-brutalist (Cabinet Grotesk + Manrope, terracotta + saffron). Lucide icons, sonner toasts.
- **AI Tutor**: Claude Sonnet 4.5 via emergentintegrations + Emergent LLM key.
- **Auth**: Bearer-only (memory + localStorage). Admin uses TC + password (24350384436 / Kerem66) → role=admin JWT.

## Implemented (latest)
- 12 units / 20 lessons (A1 + A2 starter): Selamlaşma, Sayılar/Renkler, Aile, Yiyecek, Restoran, Günlük Hayat, Zaman/Saat, Hava, Vücut/Sağlık, Doktor, Ulaşım/Yön, Alışveriş, Hobi, Perfekt
- Exercise types: multiple_choice, translate, match, sentence_builder
- XP, daily streak, hearts (with **30-min regeneration**, +1 every 30 min, capped at 5)
- Leaderboard ranked by XP
- AI Tutor chat with persistent history per user
- Admin panel (TC=24350384436, Pwd=Kerem66):
  - Stats dashboard (users/active today/units/lessons/XP/popular lessons)
  - Unit/Lesson/Exercise CRUD (full editor for exercises)
  - User management (edit XP/streak/hearts, delete with cascade, view AI tutor history)
  - Announcement broadcast (banner shown to all logged-in users)
  - Lesson preview mode

## Bug Fixes
- Removed lesson-complete double-count bug (was sending correct+1)
- Fixed CORS: removed `withCredentials` (proxy returns ACAO=*)
- Fixed admin "Yetkilendirme gerekli" 403: require_admin uses Authorization header only (no cookie fallback). Admin token kept in memory + localStorage so iframe storage isolation doesn't break it.
- Removed instant heart auto-refill — replaced with 30-min regen
- Hidden Emergent watermark via CSS

## Test Credentials
- Admin: TC=`24350384436` Şifre=`Kerem66`
- User: `test@klar.app` / `test123`

## Backlog
- **P0**: Audio (TTS) for vocabulary tiles
- **P1**: A2 expansion, friend system, weekly leagues
- **P2**: Spaced-repetition queue, push notifications
- **P2**: Achievement badges, streak freeze items

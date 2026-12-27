# SmileSlot

SmileSlot is an installable PWA for Indian dental clinics: fast appointment booking, chair/doctor conflict prevention, a daily status board, free WhatsApp click-to-chat messages, and six-month recall tracking.

## Run immediately (demo mode)

```bash
npm install
npm run dev
```

No Supabase keys are required. The app automatically uses LocalStorage demo mode and works without a backend.

## Production build and tests

```bash
npm test
npm run build
```

The build generates the PWA icons, typechecks the strict TypeScript project, and creates the service worker and installable manifest.

## Supabase cloud mode

Copy `.env.example` to `.env` and set:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Apply `supabase/migrations/0001_init.sql`, create a Supabase Auth user, and grant that user clinic membership using `supabase/README.md`. Cloud mode uses authenticated RLS policies and database-level chair/doctor overlap constraints. A last-successful snapshot is cached locally for offline schedule reloads; only network failures use that fallback.

## WhatsApp

Messages open only through the free official `https://wa.me/<91XXXXXXXXXX>?text=<encoded>` links. There is no paid WhatsApp Cloud API integration. Indian phone numbers are normalized from common `+91`, leading-zero, space, bracket, and dash formats.

## Agent and Spec Kit docs

- `AGENTS.md` — repository commands, architecture, and contribution rules.
- `.specify/memory/constitution.md` — project principles.
- `.specify/specs/001-smile-slot/` — specification, implementation plan, and tasks.

# SmileSlot Implementation Plan

## Technical context

SmileSlot is a client-side-first PWA with an optional Supabase persistence layer. It must work in a browser on a reception device with unreliable clinic Wi-Fi and must not require credentials for the demo.

## Architecture

```text
React UI / pages
       |
ClinicProvider (settings, appointments, conflict-aware commands)
       |
ClinicRepository
  |-- LocalClinicRepository (localStorage, zero config)
  `-- SupabaseClinicRepository (Supabase Auth + RLS)
       |
pure lib: whatsapp.ts, slots.ts, recalls.ts, date.ts
```

## Stack and implementation phases

1. **Scaffold and agent rules:** Vite/React/TS strict, Tailwind v4, PWA manifest/icons, Vitest/Testing Library, AGENTS.md and Spec Kit artifacts.
2. **Domain core:** Define domain types and pure phone, slot, date, and recall functions; add comprehensive unit tests.
3. **Persistence:** Implement the repository interface, LocalStorage adapter, Supabase adapter, SQL schema, RLS, indexes, and overlap constraints.
4. **Reception UI:** Setup, fast booking, schedule/status board, WhatsApp actions, and recall tracker.
5. **Offline and verification:** Explicit service-worker registration, cached app shell/schedule, icon generation, component tests, `npm test`, and `npm run build`.

## Data model

- Clinic settings include doctors and chairs as JSONB in the initial Supabase schema.
- Appointments include patient/contact details, doctor/chair, date/time/duration, treatment, status, custom recall date, reminded flag, and creation timestamp.
- Supabase adds clinic membership and RLS policies. Exclusion constraints prevent chair and doctor overlaps at the database level in addition to the UI checker.

## Offline strategy

The generated service worker precaches the application shell and static assets. Supabase GET requests use NetworkFirst runtime caching, and the repository keeps a last-successful snapshot for offline reloads (used only for network failures). LocalStorage remains available in demo mode, so a previously loaded schedule remains usable without a network request.

## Verification

- Unit tests for normalization/encoding, collisions, and recall arithmetic.
- Component tests for booking, validation, persistence, and conflict feedback.
- Strict TypeScript project references.
- Production Vite/PWA build with generated icons.

## Risks and mitigations

- **Concurrent cloud bookings:** database exclusion constraints complement the client conflict check.
- **Month-end recall errors:** pure date arithmetic with explicit clamping tests.
- **Offline cloud data:** NetworkFirst caching plus persistent local demo storage; staff should load the schedule before relying on offline cloud mode.
- **Patient privacy:** no secrets or real patient data in source; authenticated RLS for cloud mode.

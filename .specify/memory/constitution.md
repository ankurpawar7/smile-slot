# SmileSlot Constitution

**Version:** 1.0.0<br>
**Ratified:** 2026-12-27<br>
**Status:** Active

## Principles

1. **Local-first, zero-config demo.** The complete reception workflow must work without environment variables, a backend, or network access. LocalStorage is the fallback, not an afterthought.
2. **Safety before speed.** Double-booking prevention is a hard invariant for the same clinic date and time when either the chair or doctor is shared. A fast form never bypasses this rule.
3. **Free, official WhatsApp links.** Use only `https://wa.me/<normalized-number>?text=<encodeURIComponent(message)>`. Paid WhatsApp Cloud APIs are out of scope.
4. **Indian context correctness.** Phone normalization supports `+91`, a leading zero, spaces, brackets, and dashes. Recall arithmetic must handle month ends, year rollover, and leap years.
5. **Offline-capable PWA.** The installable app shell and cached schedule must remain useful when clinic Wi-Fi drops.
6. **Testable domain logic.** Phone, slot, and recall rules live in pure modules with Vitest coverage; UI behavior is tested with Testing Library.
7. **Privacy and least privilege.** Cloud data is protected by Row-Level Security and authenticated clinic membership. Credentials and real patient data must not be committed.

## Non-negotiables

- Strict TypeScript and a clean `npm test` / `npm run build`.
- Support 15- and 30-minute slots and the six appointment statuses.
- Provide booking confirmation, visit reminder, and recall actions on every appointment card.
- Preserve zero-config LocalStorage behavior when Supabase keys are absent.

## Governance

Changes to these principles require an explicit specification update and review. Implementation tasks must trace back to the SmileSlot specification and plan in `.specify/specs/001-smile-slot/`.

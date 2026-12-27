---
description: SmileSlot dental clinic appointment, WhatsApp, PWA, and recall specification
---

# SmileSlot Specification

**Feature:** 001-smile-slot<br>
**Status:** Implemented; verification passed<br>
**Branch:** `arena/1590c786-smile-slot`

## User stories

### Receptionist
As a receptionist, I want to book a walk-in or phone patient in under 15 seconds so that I can keep the front desk moving without creating chair or doctor conflicts.

### Clinic administrator
As a clinic administrator, I want to configure doctors, chairs, working hours, slot duration, clinic details, and the default recall period so that SmileSlot matches our practice.

### Doctor / front desk
As a doctor or front-desk user, I want to see the selected day's open and booked slots and update each appointment's status so that the team knows what is happening.

### Patient communicator
As a clinic team member, I want one-tap WhatsApp confirmation, reminder, and recall messages so that I can contact patients without a paid messaging API.

### Recall coordinator
As a recall coordinator, I want patients due for a six-month or custom follow-up listed with a send action and a Mark Reminded control so that no check-up is forgotten.

## Functional requirements

1. **Clinic and chair setup**
   - Configure clinic name, multiple doctors, multiple chairs, address, Google Maps link, working hours, 15/30-minute slot duration, default recall period (six months), and optional clinic WhatsApp number.
2. **Fast booking**
   - Capture patient name, Indian mobile, doctor, chair, date, time slot, treatment tag, and optional custom recall/follow-up date.
   - Treatments: Consultation, Scaling, RCT, Extraction, Braces/Aligner, Follow-up.
   - Reject a new appointment when it overlaps an existing non-cancelled appointment on the same date with the same chair **or** the same doctor.
3. **Schedule and status board**
   - Filter by date, doctor, and chair; show open and booked slots.
   - Statuses: Booked, Arrived, In-Chair, Completed, No-Show, Cancelled.
4. **WhatsApp**
   - Use only official free `wa.me` links; never use a paid Cloud API.
   - Normalize numbers to `91XXXXXXXXXX` and encode message text with `encodeURIComponent`.
   - Provide confirmation, 24-hour reminder, same-day reminder, and six-month recall actions on appointment cards.
   - Confirmation includes clinic, doctor, date, time, address, and Maps link when configured.
5. **Recall tracker**
   - Calculate appointment date + clinic recall period, or honor a custom recall date.
   - List due, non-reminded, non-cancelled patients in due-date order.
   - Provide a one-tap WhatsApp recall link and Mark Reminded action.
6. **PWA and data modes**
   - Provide an installable manifest, icons, service worker, app-shell caching, and schedule caching for offline use.
   - Use LocalStorage automatically when Supabase URL/anon key are absent; use Supabase when both are present.

## Acceptance criteria

- The documented phone examples produce `919820112345`.
- WhatsApp URLs contain `%20`, `%0A`, `%26`, and `%3F` for the corresponding message characters.
- A second booking cannot occupy an overlapping slot for the same chair or doctor; different doctors and chairs can use the same time.
- Recall dates clamp correctly at month ends and across leap years.
- The app builds and all tests pass in demo mode without Supabase credentials.

## Out of scope

- Paid WhatsApp Cloud API sending.
- Real-time multiplayer collaboration.
- Patient self-service portal and online payments.
- Multi-tenant SaaS administration beyond the clinic-membership model in the SQL migration.

## Assumptions

- The clinic operates in India and uses local `YYYY-MM-DD` dates.
- Supabase cloud deployments use Supabase Auth and grant each staff user clinic membership.
- LocalStorage is suitable for the single-device demo; cloud mode is intended for shared staff use.

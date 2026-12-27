-- SmileSlot initial schema.
-- Cloud mode uses Supabase Auth. Grant staff access by inserting their auth user
-- id into clinic_members; anonymous role has no policies by default.
-- LocalStorage demo mode does not execute or require this migration.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  clinic_name text not null,
  address text not null default '',
  maps_link text not null default '',
  working_open time not null default '09:00',
  working_close time not null default '18:00',
  slot_duration integer not null default 30 check (slot_duration in (15, 30)),
  recall_period_months integer not null default 6 check (recall_period_months > 0),
  whatsapp_number text not null default '',
  doctors jsonb not null default '[]'::jsonb,
  chairs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.clinic_members (
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null default '00000000-0000-0000-0000-000000000001'
    references public.clinics(id) on delete cascade,
  patient_name text not null,
  mobile text not null,
  doctor_id text not null,
  chair_id text not null,
  date date not null,
  start_time time not null,
  duration_min integer not null check (duration_min in (15, 30)),
  treatment text not null check (treatment in (
    'Consultation', 'Scaling', 'RCT', 'Extraction', 'Braces/Aligner', 'Follow-up'
  )),
  status text not null default 'Booked' check (status in (
    'Booked', 'Arrived', 'In-Chair', 'Completed', 'No-Show', 'Cancelled'
  )),
  recall_date date,
  reminded boolean not null default false,
  created_at timestamptz not null default now(),
  -- Generated minute ranges make overlap constraints safe for mixed durations.
  start_minute integer generated always as (
    extract(hour from start_time)::integer * 60 + extract(minute from start_time)::integer
  ) stored,
  end_minute integer generated always as (
    extract(hour from start_time)::integer * 60
    + extract(minute from start_time)::integer + duration_min
  ) stored
);

-- The fixed clinic id matches the single-clinic repository adapter. Seed it so
-- a fresh Supabase project has a usable settings row after membership is granted.
insert into public.clinics (
  id, clinic_name, address, maps_link, doctors, chairs
) values (
  '00000000-0000-0000-0000-000000000001',
  'SmileSlot Dental Clinic',
  '12 MG Road, Dadar, Mumbai 400014',
  'https://www.google.com/maps/search/?api=1&query=Dadar%2C%20Mumbai',
  '[{"id":"doc-1","name":"Dr. Anjali Mehta"},{"id":"doc-2","name":"Dr. Rohan Sharma"}]'::jsonb,
  '[{"id":"chair-1","name":"Chair 1"},{"id":"chair-2","name":"Chair 2"}]'::jsonb
) on conflict (id) do nothing;

create index if not exists appointments_schedule_idx
  on public.appointments (clinic_id, date, doctor_id, chair_id, start_time);
create index if not exists appointments_recall_idx
  on public.appointments (clinic_id, recall_date, reminded);

-- One constraint per shared resource. A booking conflicts if its chair OR its
-- doctor overlaps; cancelled rows release their ranges. btree_gist supplies the
-- uuid equality operators required by the exclusion constraints.
alter table public.appointments
  add constraint appointments_no_chair_overlap exclude using gist (
    clinic_id with =,
    chair_id with =,
    daterange(date, date + 1, '[)') with &&,
    int4range(start_minute, end_minute, '[)') with &&
  ) where (status <> 'Cancelled');

alter table public.appointments
  add constraint appointments_no_doctor_overlap exclude using gist (
    clinic_id with =,
    doctor_id with =,
    daterange(date, date + 1, '[)') with &&,
    int4range(start_minute, end_minute, '[)') with &&
  ) where (status <> 'Cancelled');

-- Security-definer membership lookup avoids recursive RLS on clinic_members.
create or replace function public.is_clinic_member(clinic_uuid uuid, user_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.clinic_members
    where clinic_id = clinic_uuid and user_id = user_uuid
  );
$$;

revoke all on function public.is_clinic_member(uuid, uuid) from public;
grant execute on function public.is_clinic_member(uuid, uuid) to authenticated;

alter table public.clinics enable row level security;
alter table public.clinic_members enable row level security;
alter table public.appointments enable row level security;

-- RLS restricts rows; these grants allow the authenticated role to use the
-- policies. Anonymous roles receive no table grants or access policies.
grant select, insert, update on public.clinics to authenticated;
grant select on public.clinic_members to authenticated;
grant select, insert, update, delete on public.appointments to authenticated;

create policy "clinic members can read clinic" on public.clinics
  for select to authenticated using (public.is_clinic_member(id, auth.uid()));
create policy "clinic members can create clinic" on public.clinics
  for insert to authenticated with check (public.is_clinic_member(id, auth.uid()));
create policy "clinic members can update clinic" on public.clinics
  for update to authenticated
  using (public.is_clinic_member(id, auth.uid()))
  with check (public.is_clinic_member(id, auth.uid()));

create policy "users can read own membership" on public.clinic_members
  for select to authenticated using (user_id = auth.uid());

create policy "clinic members can read appointments" on public.appointments
  for select to authenticated using (public.is_clinic_member(clinic_id, auth.uid()));
create policy "clinic members can create appointments" on public.appointments
  for insert to authenticated
  with check (public.is_clinic_member(clinic_id, auth.uid()));
create policy "clinic members can update appointments" on public.appointments
  for update to authenticated
  using (public.is_clinic_member(clinic_id, auth.uid()))
  with check (public.is_clinic_member(clinic_id, auth.uid()));
create policy "clinic members can delete appointments" on public.appointments
  for delete to authenticated using (public.is_clinic_member(clinic_id, auth.uid()));

-- Grant a staff user after creating them in Supabase Auth (replace the UUID):
-- insert into public.clinic_members (clinic_id, user_id)
-- values ('00000000-0000-0000-0000-000000000001', '<auth-user-uuid>');

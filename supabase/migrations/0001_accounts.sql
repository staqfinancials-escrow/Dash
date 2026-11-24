-- M4: organizations (tenants), memberships (roles per area), and each org's
-- Google Sheet connection. Applied via `supabase db push` or the Supabase SQL
-- editor once a project exists (see DECISIONS.md for setup).

create extension if not exists pgcrypto;

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create type membership_role as enum ('ceo', 'department_head', 'staff');

-- area_ids holds lending-pack area ids (e.g. 'finance', 'risk_acceptance').
-- Ignored for 'ceo', who sees every area. Empty for a department_head/staff
-- row means "not yet assigned an area" rather than "sees everything".
create table memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role membership_role not null,
  area_ids text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

-- One sheet connection per org for now (section 1's first customer is a
-- single company). The refresh token is encrypted at the application layer
-- (lib/crypto.ts) before it ever reaches this column — Postgres's own
-- disk encryption is not a substitute for that, per section 10's "encrypt
-- stored tokens" rule.
--
-- google_sheet_id is nullable: the row is created right after the CEO's
-- first Google sign-in (when we have the refresh token but not yet a sheet
-- to read), and filled in once they paste their sheet ID on the settings
-- page. Null here means "fall back to sample data", same as an unconfigured
-- connector did before accounts existed.
create table sheet_connections (
  org_id uuid primary key references organizations(id) on delete cascade,
  google_sheet_id text,
  connected_email text not null,
  encrypted_refresh_token text not null,
  updated_at timestamptz not null default now()
);

alter table organizations enable row level security;
alter table memberships enable row level security;
alter table sheet_connections enable row level security;

-- The app's server code reads/writes with the service-role key (bypasses
-- RLS); these policies are defense in depth for any future direct client use.
create policy "memberships_select_own" on memberships
  for select using (user_id = auth.uid());

create policy "organizations_select_member" on organizations
  for select using (
    exists (select 1 from memberships m where m.org_id = organizations.id and m.user_id = auth.uid())
  );

create policy "sheet_connections_select_member" on sheet_connections
  for select using (
    exists (select 1 from memberships m where m.org_id = sheet_connections.org_id and m.user_id = auth.uid())
  );

create policy "sheet_connections_write_ceo" on sheet_connections
  for all using (
    exists (
      select 1 from memberships m
      where m.org_id = sheet_connections.org_id and m.user_id = auth.uid() and m.role = 'ceo'
    )
  )
  with check (
    exists (
      select 1 from memberships m
      where m.org_id = sheet_connections.org_id and m.user_id = auth.uid() and m.role = 'ceo'
    )
  );

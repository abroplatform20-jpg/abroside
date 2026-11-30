-- ABRO V3 Phase 1: private customer service enquiries
-- Review this script before running it in Supabase SQL Editor.
-- It relies on the existing public.is_admin() function already used by ABRO.

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 2 and 120),
  organization_name text check (organization_name is null or char_length(organization_name) <= 180),
  email text not null check (char_length(email) between 5 and 254),
  phone text check (phone is null or char_length(phone) <= 40),
  service_type text not null check (char_length(service_type) between 3 and 120),
  budget_range text check (budget_range is null or char_length(budget_range) <= 80),
  project_description text not null check (char_length(project_description) between 30 and 4000),
  status text not null default 'new'
    check (status in ('new','reviewing','proposal_sent','accepted','declined','completed')),
  admin_notes text not null default ''
    check (char_length(admin_notes) <= 3000)
);

alter table public.service_requests enable row level security;

-- Remove broad table privileges, then grant only the operations required.
revoke all on table public.service_requests from anon, authenticated;
grant insert (
  customer_name, organization_name, email, phone,
  service_type, budget_range, project_description
) on table public.service_requests to anon, authenticated;

grant select on table public.service_requests to authenticated;
grant update (status, admin_notes) on table public.service_requests to authenticated;

drop policy if exists "Public can submit service enquiries" on public.service_requests;
create policy "Public can submit service enquiries"
on public.service_requests
for insert
to anon, authenticated
with check (status = 'new' and admin_notes = '');

drop policy if exists "Admins can view service enquiries" on public.service_requests;
create policy "Admins can view service enquiries"
on public.service_requests
for select
to authenticated
using (public.is_admin() = true);

drop policy if exists "Admins can update service enquiries" on public.service_requests;
create policy "Admins can update service enquiries"
on public.service_requests
for update
to authenticated
using (public.is_admin() = true)
with check (public.is_admin() = true);

-- No public SELECT, UPDATE, or DELETE policy is created.

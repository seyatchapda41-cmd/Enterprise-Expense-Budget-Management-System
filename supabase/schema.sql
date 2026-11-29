-- Enterprise Expense and Budget Management System
-- Replaces the personal-finance tables in this database.

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.delete_own_account() cascade;

drop table if exists public.auth_attempt_limits cascade;
drop table if exists public.support_replies cascade;
drop table if exists public.support_messages cascade;
drop table if exists public.payments cascade;
drop table if exists public.transaction_reviews cascade;
drop table if exists public.transactions cascade;
drop table if exists public.savings_goals cascade;
drop table if exists public.monthly_budgets cascade;
drop table if exists public.categories cascade;
drop table if exists public.admin_audit_log cascade;
drop table if exists public.admin_users cascade;
drop table if exists public.platform_settings cascade;
drop table if exists public.project_reviews cascade;
drop table if exists public.profiles cascade;
drop table if exists public.claims cascade;
drop table if exists public.budgets cascade;
drop table if exists public.audit_events cascade;
drop table if exists public.expense_categories cascade;
drop table if exists public.departments cascade;
drop table if exists public.organization cascade;

create table public.organization (
  id integer primary key check (id = 1),
  name text not null default 'Company',
  currency text not null default 'XAF'
);
insert into public.organization (id, name, currency) values (1, 'Company', 'XAF');

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  receipt_required boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('admin', 'employee')),
  department_id uuid references public.departments (id),
  created_at timestamptz not null default now(),
  constraint employee_has_department check (role = 'admin' or department_id is not null)
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id),
  category_id uuid not null references public.expense_categories (id),
  period_start date not null,
  period_end date not null,
  amount numeric(14, 2) not null check (amount >= 0),
  unique (department_id, category_id, period_start, period_end)
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles (id) on delete cascade,
  department_id uuid not null references public.departments (id),
  category_id uuid not null references public.expense_categories (id),
  expense_date date not null,
  amount numeric(14, 2) not null check (amount > 0),
  description text not null,
  receipt_path text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'approved', 'rejected', 'paid')),
  budget_warning text,
  decision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.organization enable row level security;
alter table public.departments enable row level security;
alter table public.expense_categories enable row level security;
alter table public.profiles enable row level security;
alter table public.budgets enable row level security;
alter table public.claims enable row level security;
alter table public.audit_events enable row level security;

create policy organization_read on public.organization
  for select to authenticated using (true);

create policy departments_read on public.departments
  for select to authenticated using (true);
create policy departments_admin on public.departments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy categories_read on public.expense_categories
  for select to authenticated using (true);
create policy categories_admin on public.expense_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy profiles_read on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

create policy budgets_read on public.budgets
  for select to authenticated using (true);
create policy budgets_admin on public.budgets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy claims_select on public.claims
  for select to authenticated using (employee_id = auth.uid() or public.is_admin());

create policy claims_insert on public.claims
  for insert to authenticated with check (
    employee_id = auth.uid()
    and status = 'draft'
    and department_id = (select department_id from public.profiles where id = auth.uid())
  );

create policy claims_employee_update on public.claims
  for update to authenticated using (
    employee_id = auth.uid() and status in ('draft', 'rejected')
  ) with check (
    employee_id = auth.uid() and status in ('draft', 'submitted')
  );

create policy claims_admin_update on public.claims
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_admin_read on public.audit_events
  for select to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

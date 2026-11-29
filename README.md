# Enterprise Expense and Budget Management System

One company. An admin sets departments, categories, employees, and budgets. Employees submit expense claims. Only a paid claim reduces the remaining budget.

The requirements are in `docs/SRS.md`.

## Run

```bash
npm install
```

Copy `.env.example` to `.env.local` and set the Supabase URL, anon key, and service role key. Apply `supabase/schema.sql` in the Supabase SQL editor. That replaces the old personal-finance tables. Then:

```bash
npm run dev
```

Open the site and create the admin once at `/setup`.

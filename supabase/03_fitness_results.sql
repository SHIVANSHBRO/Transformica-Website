-- Anonymous results of the website's 2-minute fitness check.
-- Run once in the Supabase SQL editor (the website's project). Safe to re-run.
--
-- What's stored: the answers and the result, with no name, phone, email or
-- device ID, and never the health conditions (PCOS, thyroid, diabetes,
-- after pregnancy, injury): those only travel in the WhatsApp message the
-- visitor chooses to send (owner's decision, 2026-12-13).
--
-- The public site can only INSERT. Nobody can read rows through the public
-- key; read them in the dashboard or with the service role.

create table if not exists public.fitness_results (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  goal text,
  gender text,
  age smallint check (age between 10 and 100),
  height_cm smallint check (height_cm between 100 and 230),
  weight_kg numeric(5, 1) check (weight_kg between 25 and 250),
  exercise text,
  workout_time text,
  equipment text,
  diet_quality text,
  diet_type text,
  sleep_hours numeric(3, 1) check (sleep_hours between 0 and 14),
  stress text,
  support text,
  score smallint check (score between 0 and 18),
  level text,
  weakest text,
  recommended_plan text,
  bmi numeric(4, 1),
  kcal_estimate smallint,
  -- keep free text short so the table can't be used to store junk
  constraint fitness_results_text_lengths check (
    coalesce(length(goal), 0) <= 40 and coalesce(length(gender), 0) <= 40 and
    coalesce(length(exercise), 0) <= 60 and coalesce(length(workout_time), 0) <= 60 and
    coalesce(length(equipment), 0) <= 60 and coalesce(length(diet_quality), 0) <= 60 and
    coalesce(length(diet_type), 0) <= 40 and coalesce(length(stress), 0) <= 40 and
    coalesce(length(support), 0) <= 80 and coalesce(length(level), 0) <= 20 and
    coalesce(length(weakest), 0) <= 20 and coalesce(length(recommended_plan), 0) <= 20
  )
);

alter table public.fitness_results enable row level security;

drop policy if exists fitness_results_public_insert on public.fitness_results;
create policy fitness_results_public_insert on public.fitness_results
  for insert to anon, authenticated
  with check (true);

-- no select / update / delete policies: the public key can't read or change rows

create index if not exists fitness_results_created_at_idx on public.fitness_results (created_at desc);

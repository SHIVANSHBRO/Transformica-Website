-- People who finish the website's 2-minute fitness check and want a coach.
-- 5 of 5. Run after 01 to 04, in the Supabase SQL editor. Safe to run again.
-- The website now saves here instead of in fitness_results (03), which it no
-- longer writes to.
--
-- What's stored: the name and WhatsApp number they give, their answers, the
-- result, and which ad they came from. Never the health conditions they tick
-- (PCOS, thyroid, diabetes, after pregnancy, injury): those only travel in the
-- WhatsApp message the visitor chooses to send. Nothing is stored for anyone
-- under 18.
--
-- To see new people: Table Editor → leads, newest first.
-- To delete someone who asks: find their number there and delete the row.
--
-- The public site can only INSERT. Nobody can read, change or delete rows
-- through the public key.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(btrim(name)) between 2 and 60),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  ad_source text,
  ad_campaign text,
  goal text,
  gender text,
  age smallint not null check (age between 18 and 100),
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
  constraint leads_text_lengths check (
    coalesce(length(ad_source), 0) <= 80 and coalesce(length(ad_campaign), 0) <= 80 and
    coalesce(length(goal), 0) <= 40 and coalesce(length(gender), 0) <= 40 and
    coalesce(length(exercise), 0) <= 60 and coalesce(length(workout_time), 0) <= 60 and
    coalesce(length(equipment), 0) <= 60 and coalesce(length(diet_quality), 0) <= 60 and
    coalesce(length(diet_type), 0) <= 40 and coalesce(length(stress), 0) <= 40 and
    coalesce(length(support), 0) <= 80 and coalesce(length(level), 0) <= 20 and
    coalesce(length(weakest), 0) <= 20 and coalesce(length(recommended_plan), 0) <= 20
  )
);

alter table public.leads enable row level security;

drop policy if exists leads_public_insert on public.leads;
create policy leads_public_insert on public.leads
  for insert to anon, authenticated
  with check (true);

-- no select / update / delete policies: the public key can't read or change rows

create index if not exists leads_created_at_idx on public.leads (created_at desc);

revoke select, update, delete, truncate on public.leads from anon, authenticated;
grant insert on public.leads to anon, authenticated;

-- a ceiling on how fast people can arrive (a real busy day is far below it)
create or replace function public.limit_leads()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  -- one at a time, so many requests at once can't slip past the count
  perform pg_advisory_xact_lock(hashtext('leads'));
  if (select count(*) from public.leads where created_at > now() - interval '10 minutes') >= 60
     or (select count(*) from public.leads where created_at > now() - interval '1 day') >= 1500 then
    raise exception 'Too many just now, please try again later' using errcode = 'P0001';
  end if;
  new.id := gen_random_uuid();
  new.created_at := now();
  return new;
end $$;
revoke all on function public.limit_leads() from public, anon, authenticated;

drop trigger if exists leads_limit on public.leads;
create trigger leads_limit
  before insert on public.leads
  for each row execute function public.limit_leads();

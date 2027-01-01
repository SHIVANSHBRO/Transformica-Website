-- People who pay for the 13-week challenge on the website.
-- 6 of 6. Run after 01 to 05, in the Supabase SQL editor. Safe to run again.
--
-- To see who has joined: Table Editor → challenge_orders, and filter on
-- "paid_at is not null". A row without paid_at is someone who reached the
-- payment and didn't finish.
--   duplicate          the same WhatsApp number paid twice: refund this one
--   second_payment_id  the same order was paid twice: refund this payment
--   test               made with Razorpay's test keys; never counted
--
-- The public key can't read or write here at all. Only the website's own
-- server code can (supabase/functions/razorpay), through the functions below.

create table if not exists public.challenge_orders (
  id bigint generated always as identity primary key,
  number text not null unique default 'TX-' || upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now(),
  test boolean not null default false,
  name text not null check (length(btrim(name)) between 2 and 60),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  amount integer not null check (amount > 0), -- in paise
  order_id text unique,
  payment_id text,
  paid_at timestamptz,
  duplicate boolean not null default false,
  second_payment_id text,
  last_error text,
  refund_id text,
  refunded integer not null default 0, -- in paise
  refunded_at timestamptz,
  ad jsonb -- which advert they came from, and only if they agreed, what Meta and Google need to count it
);
create index if not exists challenge_orders_phone_idx on public.challenge_orders (phone);
create index if not exists challenge_orders_payment_idx on public.challenge_orders (payment_id);

alter table public.challenge_orders enable row level security; -- and no policies: nobody gets in with the public key
revoke all on public.challenge_orders from anon, authenticated;

/* ─── how many places have gone ─────────────────────────────────────────── */
create or replace function public.challenge_sold(p_test boolean)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.challenge_orders
  where test = p_test and paid_at is not null and not duplicate and refunded < amount;
$$;

/* ─── someone is about to pay ───────────────────────────────────────────── */
-- One open order for each number: pressing Pay twice, or coming back an hour
-- later, gives the same one again.
create or replace function public.challenge_start(p_name text, p_phone text, p_amount integer, p_places integer, p_test boolean, p_ad jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.challenge_orders;
begin
  perform pg_advisory_xact_lock(hashtext('challenge_orders')); -- one at a time
  if exists (select 1 from public.challenge_orders where phone = p_phone and test = p_test and paid_at is not null and refunded < amount) then
    return jsonb_build_object('state', 'joined');
  end if;
  if public.challenge_sold(p_test) >= p_places then
    return jsonb_build_object('state', 'full');
  end if;
  update public.challenge_orders set name = p_name, ad = coalesce(p_ad, ad)
    where id = (select id from public.challenge_orders
                where phone = p_phone and test = p_test and paid_at is null and amount = p_amount and created_at > now() - interval '1 day'
                order by id desc limit 1)
    returning * into r;
  if r.id is null then
    if (select count(*) from public.challenge_orders where created_at > now() - interval '10 minutes') >= 60 then
      return jsonb_build_object('state', 'busy');
    end if;
    insert into public.challenge_orders (name, phone, amount, test, ad) values (p_name, p_phone, p_amount, p_test, p_ad) returning * into r;
  end if;
  return jsonb_build_object('state', 'ready', 'number', r.number, 'order_id', r.order_id);
end $$;

-- Razorpay's number for the order. If two requests race, the first one stays.
create or replace function public.challenge_order(p_number text, p_order_id text)
returns text language sql security definer set search_path = '' as $$
  update public.challenge_orders set order_id = coalesce(order_id, p_order_id) where number = p_number returning order_id;
$$;

/* ─── what Razorpay says happened ───────────────────────────────────────── */
-- "first" is true once for each order, so nothing is counted or sent twice.
create or replace function public.challenge_paid(p_order_id text, p_payment_id text, p_amount integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.challenge_orders; is_first boolean := false;
begin
  perform pg_advisory_xact_lock(hashtext('challenge_orders'));
  select * into r from public.challenge_orders where order_id = p_order_id;
  if r.id is null then return jsonb_build_object('state', 'unknown'); end if;
  if p_amount is distinct from r.amount then
    update public.challenge_orders set last_error = 'paid ' || p_amount || ' paise instead of ' || amount where id = r.id;
    return jsonb_build_object('state', 'wrong');
  end if;
  if r.paid_at is null then
    is_first := true;
    update public.challenge_orders set
      paid_at = now(), payment_id = p_payment_id, last_error = null,
      duplicate = exists (select 1 from public.challenge_orders o where o.phone = r.phone and o.test = r.test and o.id <> r.id and o.paid_at is not null and o.refunded < o.amount)
      where id = r.id returning * into r;
  elsif r.payment_id is distinct from p_payment_id then
    update public.challenge_orders set second_payment_id = p_payment_id where id = r.id;
  end if;
  return jsonb_build_object('state', 'paid', 'first', is_first, 'number', r.number, 'duplicate', r.duplicate, 'amount', r.amount, 'test', r.test, 'ad', r.ad);
end $$;

create or replace function public.challenge_failed(p_order_id text, p_error text)
returns void language sql security definer set search_path = '' as $$
  update public.challenge_orders set last_error = left(p_error, 200) where order_id = p_order_id and paid_at is null;
$$;

create or replace function public.challenge_refunded(p_payment_id text, p_refund_id text, p_total integer)
returns void language sql security definer set search_path = '' as $$
  update public.challenge_orders set refund_id = p_refund_id, refunded = greatest(refunded, p_total), refunded_at = now() where payment_id = p_payment_id;
$$;

-- for the page people land on after paying
create or replace function public.challenge_state(p_number text)
returns text language sql stable security definer set search_path = '' as $$
  select case when paid_at is not null then 'paid' else 'waiting' end from public.challenge_orders where number = p_number;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'challenge_sold(boolean)', 'challenge_start(text, text, integer, integer, boolean, jsonb)', 'challenge_order(text, text)',
    'challenge_paid(text, text, integer)', 'challenge_failed(text, text)', 'challenge_refunded(text, text, integer)', 'challenge_state(text)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

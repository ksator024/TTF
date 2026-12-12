-- TTF Intent – Grundschema (#20)
-- Einspielen: Supabase Dashboard → SQL Editor → Inhalt einfügen → Run
-- (oder `supabase db push`, falls CLI verbunden). Idempotent geschrieben.
--
-- Kein Auth (Login nur per Profil-Link, siehe DECISIONS.md) → RLS an, aber
-- offene Policies für anon. Echte Auth = später.

create extension if not exists pgcrypto;

-- ── profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          text primary key default gen_random_uuid()::text,
  name        text not null,
  language    text not null default 'de',
  needs       text[] not null default array['text'],
  verbosity   text not null default 'short' check (verbosity in ('short', 'long')),
  situation   text not null default 'default'
              check (situation in ('default', 'meeting', 'driving', 'busy')),
  voice_id    text,
  avatar      text,
  created_at  timestamptz not null default now(),
  constraint profiles_needs_valid check (
    cardinality(needs) >= 1 and needs <@ array['text', 'audio', 'visual']
  )
);

-- ── intents ─────────────────────────────────────────────────────────────────
create table if not exists public.intents (
  id             text primary key default gen_random_uuid()::text,
  kind           text not null check (kind in ('yes_no', 'choice', 'info')),
  topic          text not null,
  summary        text not null,
  deadline       timestamptz,
  context        jsonb not null default '[]'::jsonb,   -- ContextItem[]
  options        jsonb,                                -- IntentOption[] | null
  emotion        jsonb not null,                       -- Emotion
  original       jsonb not null,                       -- Original
  language       text not null,
  sender_id      text not null references public.profiles (id) on delete cascade,
  recipient_ids  text[] not null default '{}',
  is_fallback    boolean not null default false,
  created_at     timestamptz not null default now()
);
create index if not exists intents_sender_idx on public.intents (sender_id, created_at desc);
create index if not exists intents_recipients_idx on public.intents using gin (recipient_ids);

-- ── replies ─────────────────────────────────────────────────────────────────
create table if not exists public.replies (
  id                text primary key default gen_random_uuid()::text,
  intent_id         text not null references public.intents (id) on delete cascade,
  from_id           text not null references public.profiles (id) on delete cascade,
  answer            text not null check (answer in ('yes', 'no', 'choice', 'counter', 'info')),
  option_id         text,
  counter_proposal  text,
  summary           text,
  emotion           jsonb,                             -- Emotion | null
  original          jsonb not null,                    -- Original
  created_at        timestamptz not null default now()
);
create index if not exists replies_intent_idx on public.replies (intent_id, created_at);

-- ── RLS: offen für anon (Demo ohne Auth) ────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.intents  enable row level security;
alter table public.replies  enable row level security;

drop policy if exists "open_all" on public.profiles;
drop policy if exists "open_all" on public.intents;
drop policy if exists "open_all" on public.replies;
create policy "open_all" on public.profiles for all to anon, authenticated using (true) with check (true);
create policy "open_all" on public.intents  for all to anon, authenticated using (true) with check (true);
create policy "open_all" on public.replies  for all to anon, authenticated using (true) with check (true);

-- ── Realtime ────────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles', 'intents', 'replies'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ── Storage: Original-Audio (öffentlich lesbar → abspielbare URL) ───────────
insert into storage.buckets (id, name, public)
values ('audio', 'audio', true)
on conflict (id) do update set public = true;

drop policy if exists "audio_read" on storage.objects;
drop policy if exists "audio_upload" on storage.objects;
create policy "audio_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'audio');
create policy "audio_upload" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'audio');

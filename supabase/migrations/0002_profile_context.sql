-- TTF – Profil: Sprache je Lebensbereich + Medium je Situation (#88)
-- Einspielen: Supabase Dashboard → SQL Editor → Inhalt einfügen → Run. Idempotent.
-- Beide Spalten optional; `core/data` schreibt sie nur, wenn sie gesetzt sind.

alter table public.profiles
  add column if not exists language_by_context jsonb,   -- { work?: "de", private?: "tr" }
  add column if not exists medium_by_situation jsonb;   -- { driving?: { need, verbosity }, ... }

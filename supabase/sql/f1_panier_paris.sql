-- ============================================================
-- INSIDERS — Phase 2 / F1 : panier de paris
-- ============================================================
-- À exécuter dans Supabase SQL Editor.
-- Idempotent : tu peux le runner plusieurs fois sans casser quoi que ce soit.

-- 1. Lier un pari à un match de l'API tennis (pour auto-settle plus précis)
alter table public.bets
  add column if not exists tennis_match_id text;

create index if not exists bets_tennis_match_idx on public.bets(tennis_match_id)
  where tennis_match_id is not null;

-- 2. Tracker la source d'un pari (manuel, depuis un match, importé CSV, etc.)
alter table public.bets
  add column if not exists source text default 'manual';

-- Valeurs possibles :
--   'manual'        : saisi manuellement (formulaire AddBet classique)
--   'match'         : ajouté via le wizard depuis un match API
--   'csv_insiders'  : importé via CSV Insiders (F4)
--   'csv_betanalytix' : importé depuis BetAnalytix (F4)
--   'mass_manual'   : saisie manuelle massive (F4)

-- 3. Pour le futur F4 (import) — flag d'import + batch ID
alter table public.bets
  add column if not exists imported boolean default false;

alter table public.bets
  add column if not exists import_batch_id uuid;

create index if not exists bets_import_batch_idx on public.bets(import_batch_id)
  where import_batch_id is not null;

-- ============================================================
-- VERIFICATION
-- ============================================================
-- select column_name, data_type, column_default from information_schema.columns
--   where table_schema = 'public' and table_name = 'bets'
--   and column_name in ('tennis_match_id', 'source', 'imported', 'import_batch_id');
-- → tu dois voir 4 lignes.

-- ============================================================
-- Versione: 20261211160000 — Vista pubblica results_public
-- Ordine: dopo supabase/schema.sql e /supabase/policies/*
--
-- COSA PROTEGGE: e' la sostituzione dell'endpoint GET /api/results
-- per i client pubblici (browser). Doppio sbarramento sui dati
-- personali:
--   1. non seleziona mai birth_year -> l'anno di nascita non esce
--      dalla vista, qualunque cosa il client chieda;
--   2. security_invoker = true -> la vista esegue RLS e permessi di
--      CHI LA CHIEDE (anon), non del proprietario: se un giorno la
--      policy di lettura su results sara' ristretta, la vista si
--      chiude da sola invece di bypassarla (comportamento di default
--      delle viste: executare col proprietario e bypassare la RLS).
-- ============================================================

create or replace view public.results_public
with (security_invoker = true) as
select
  id,
  name,
  age,
  score,
  direct_correct_count,
  correct_count,
  answers_count,
  game_time,
  played_at,
  answered_ids
  -- birth_year INTENZIONALMENTE ASSENTE: dato personale, non esce mai
  -- da qui. Chi lo vuole (admin, report) interroga la tabella con
  -- service_role.
from public.results
order by score desc nulls last;

comment on view public.results_public is
  'Classifica pubblica senza birth_year: endpoint di lettura per client anonimi.';

grant select on public.results_public to anon, authenticated, service_role;

-- Endpoint risultante (PostgREST, esposto automaticamente):
--   GET {SUPABASE_URL}/rest/v1/results_public?select=*&order=score.desc
--   Header: apikey: <anon key>  e  Authorization: Bearer <anon key>
-- Esempi curl/JS in supabase/README.md.
--
-- ATTENZIONE: sulla VISTA si puo' usare select=* (contiene solo colonne
-- pubbliche); sulla TABELLA results, per anon, no (errore 42501).

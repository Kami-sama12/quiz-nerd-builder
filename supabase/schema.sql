-- ============================================================
-- Quiz Nerd Builder — schema Supabase
-- PREREQUISITO: eseguire questo file PRIMA di /supabase/policies/*.sql.
-- Richiede un progetto Supabase (ruoli anon, authenticated, service_role).
--
-- Mappa i due JSON attuali del progetto:
--   quiz-questions.json  ->  public.questions
--   quiz-results.json    ->  public.results
-- ============================================================

-- Domande del quiz. id e' text perche' i dati reali mescolano id numerici
-- (1, 2, 3...) e id generati dal client ("q-1783762729825").
create table public.questions (
  id            text primary key,
  category      text     not null,
  category_en   text,                    -- traduzione EN (opzionale)
  text          text     not null,
  text_en       text,                    -- traduzione EN (opzionale)
  choices       jsonb    not null check (jsonb_array_length(choices) = 4),
  choices_en    jsonb             check (choices_en is null or jsonb_array_length(choices_en) = 4),
  correct_index smallint not null check (correct_index between 1 and 4)  -- 1-based, come da UI
);

comment on table public.questions is
  'Domande del quiz: dati pubblici di gioco, nessun dato personale.';

-- Risultati delle partite. CONTIENE DATI PERSONALI (nome, birth_year):
-- e' la tabella piu' sensibile del progetto, RLS obbligatoria.
create table public.results (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,     -- nome giocatore (dato personale)
  birth_year           int  not null check (birth_year between 1900 and 2100),  -- dato personale
  age                  int  not null check (age between 0 and 150),
  score                numeric,
  direct_correct_count int  default 0,
  correct_count        int  default 0,
  answers_count        int  default 0,
  game_time            int  default 0,    -- secondi
  played_at            bigint,            -- epoch ms, come dal frontend
  answered_ids         text[]             -- id delle domande giocate
);

comment on table public.results is
  'Risultati partite: contiene dati personali (nome, birth_year) - RLS obbligatoria.';

-- Convenzione colonne: snake_case (PostgREST) vs camelCase (JSON):
--   birthYear -> birth_year, playedAt -> played_at, answeredIds -> answered_ids,
--   answersCount -> answers_count, directCorrectCount -> direct_correct_count

-- ------------------------------------------------------------
-- Concessioni base (grant).
-- Supabase concede di default TUTTO a anon/authenticated sulle nuove tabelle:
-- qui restringiamo, cosi' il permesso mancante blocca l'accesso anche se
-- una policy fosse scritta male (difesa in profondita').
-- ------------------------------------------------------------

-- Domande: leggere possono tutti (servono per giocare), scrivere solo autenticati.
revoke all on public.questions from anon, authenticated;
grant select on public.questions to anon, authenticated;
grant insert, update, delete on public.questions to authenticated;

-- Risultati: la classifica va letta da tutti, MA SENZA birth_year.
-- Il permesso e' per colonna: il dato personale resta invisibile ad anon
-- anche senza toccare le policy.
revoke all on public.results from anon, authenticated;
grant select (id, name, age, score, direct_correct_count, correct_count,
              answers_count, game_time, played_at, answered_ids)
  on public.results to anon, authenticated;
-- I giocatori anonimi devono poter salvare il proprio risultato:
grant insert on public.results to anon, authenticated;
-- Modificare/cancellare risultati NON e' permesso ad alcun utente:
-- nessun grant e nessuna policy di update/delete per anon/authenticated
-- (default-deny, due livelli). Le uniche modifiche possibili passano da
-- server.py con la service_role key (bypassa RLS): vedi tests/.
grant insert on public.results to anon, authenticated;

-- service_role (chiavi server-side, es. server.py): bypassa la RLS e
-- mantiene tutti i permessi -> unico attore che puo' leggere birth_year,
-- modificare e cancellare righe. Non deve mai arrivare al client
-- (verificato dai test in supabase/tests/).
grant select, insert, update, delete
  on public.questions, public.results to service_role;

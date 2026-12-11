-- ============================================================
-- Versione: 20261211150000 — Abilita RLS su TUTTE le tabelle
-- Ordine di esecuzione: 1) supabase/schema.sql  2) QUESTO FILE
--   3) 20261211150100_policies_questions.sql
--   4) 20261211150200_policies_results.sql
-- Eseguire nel SQL editor di Supabase (o copiare in
-- supabase/migrations/ per `supabase db push`).
--
-- COSA PROTEGGE: senza RLS, le chiavi esposte nel browser (anon key)
-- leggono e scrivono ogni tabella per cui esiste un grant. Con la RLS
-- attiva, ogni riga e' visibile/modificabile SOLO se una policy lo
-- consente: i file seguenti diventano l'unica autorizzazione.
-- ============================================================

do $$
declare
  t record;
begin
  for t in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t.tablename);
    raise notice 'RLS abilitata su public.%', t.tablename;
  end loop;
end $$;

-- Nota 1: Supabase NON abilita la RLS automaticamente sulle tabelle create
-- via SQL: ogni NUOVA tabella deve passare da questo script.
--
-- Nota 2: qui non usiamo "force row level security", che renderebbe la RLS
-- valida anche per il proprietario (ruolo postgres): bloccherebbe le
-- modifiche dal dashboard di Supabase. Aggiungere `force` e' un
-- indurimento opzionale se si rinuncia all'editor del dashboard.
--
-- Nota 3: le tabelle con dati personali (vedi schema.sql) richiedono anche
-- i permessi per colonna: rifare il revoke/grant su ogni nuova tabella
-- del genere.

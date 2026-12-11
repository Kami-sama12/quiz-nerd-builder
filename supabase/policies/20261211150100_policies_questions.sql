-- ============================================================
-- Versione: 20261211150100 — Policy per public.questions
-- Ordine: dopo 20261211150000_enable_rls_all_tables.sql
-- ============================================================

-- POLICY: lettura pubblica delle domande.
-- COSA PROTEGGE: senza questa policy, con la RLS attiva, i giocatori
-- (anon) vedrebbero ZERO domande e il quiz si romperebbe. La lettura
-- aperta e' intenzionale: questa tabella contiene solo dati di gioco,
-- nessun dato personale, quindi non c'e' nulla da nascondere.
create policy "questions_select_public"
on public.questions
for select to anon, authenticated
using (true);

-- POLICY: inserimento domande solo da utenti autenticati.
-- COSA PROTEGGE: l'integrita' del dataset — senza, chiunque possieda la
-- anon key potrebbe iniettare domande fasulle, risposte truccate o
-- spam, rovinando il quiz per tutti.
create policy "questions_insert_authenticated"
on public.questions
for insert to authenticated
with check (true);

-- POLICY: modifica domande solo da utenti autenticati.
-- COSA PROTEGGE: le risposte corrette (anti-cheat: nessuno puo' cambiare
-- la risposta giusta a proprio vantaggio) e il contenuto del quiz da
-- riscritture anonime. La modifica e' un'operazione da editor/admin.
create policy "questions_update_authenticated"
on public.questions
for update to authenticated
using (true)
with check (true);

-- POLICY: eliminazione domande solo da utenti autenticati.
-- COSA PROTEGGE: il dataset da cancellazione anonima (vandalismo o
-- svuotamento totale del quiz).
create policy "questions_delete_authenticated"
on public.questions
for delete to authenticated
using (true);

-- LIMITAZIONE NOTA (in piano lavori): oggi non esiste un ruolo admin,
-- quindi "authenticated" = qualsiasi utente registrato. Quando ci sara'
-- un ruolo, sostituire using(true) con la condizione sul ruolo di
-- auth.uid(). Alternativa consigliata: le scritture passano da
-- server.py con la service_role key (bypassa RLS) e il browser resta
-- solo in lettura.

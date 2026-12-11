-- ============================================================
-- Versione: 20261211150200 — Policy per public.results
-- Ordine: dopo 20261211150100_policies_questions.sql
-- ATTENZIONE: questa tabella contiene DATI PERSONALI (nome, birth_year).
-- ============================================================

-- POLICY: lettura pubblica dei risultati (classifica e storico).
-- COSA PROTEGGE: non la secrecy dei dati (la classifica deve essere
-- pubblica: nome, eta', punteggio), ma e' il perimetro entro cui opera
-- il blocco vero e proprio: il permesso per colonna in schema.sql
-- esclude birth_year, quindi l'anno di nascita NON e' leggibile da anon
-- anche se questa policy consente la lettura. Senza la policy, con la
-- RLS attiva, la classifica resterebbe vuota per tutti.
create policy "results_select_public_leaderboard"
on public.results
for select to anon, authenticated
using (true);

-- POLICY: inserimento del proprio risultato da parte del giocatore.
-- COSA PROTEGGE: il salvataggio del punteggio — senza questa policy la
-- RLS bloccherebbe ogni insert e i risultati non verrebbero mai salvati.
-- Con `with check (true)` ammette qualsiasi riga: e' di proposito, perche'
-- e' il giocatore a dichiarare i propri dati. NON impedisce di
-- falsificare il punteggio: la validazione lato server (service_role)
-- e' il rimedio previsto, non la RLS.
create policy "results_insert_own"
on public.results
for insert to anon, authenticated
with check (true);

-- POLICY: aggiornamento risultati solo da utenti autenticati.
-- COSA PROTEGGE: i dati personali (nome, eta') e i punteggi da
-- manipolazione anonima — nessuno puo' alterare la classifica o i dati
-- degli altri giocatori finche' non e' autenticato.
create policy "results_update_authenticated"
on public.results
for update to authenticated
using (true)
with check (true);

-- POLICY: eliminazione risultati solo da utenti autenticati.
-- COSA PROTEGGE: la cancellazione anonima di dati personali altrui e la
-- distruzione dello storico partite (nessun "wipe" della classifica da
-- fuori). La cancellazione resta disponibile all'admin autenticato e a
-- server.py via service_role (es. il pulsante "Pulisci risultati").
create policy "results_delete_authenticated"
on public.results
for delete to authenticated
using (true);

-- LIMITAZIONE NOTA: come per questions, "authenticated" oggi non distingue
-- utenti normali da admin: da restringere al ruolo appena esistera'.

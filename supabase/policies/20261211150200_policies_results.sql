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

-- POLICY: (nessuna) aggiornamento risultati.
-- COSA PROTEGGE: qui NON viene creata nessuna policy di update per
-- anon/authenticated, e il relativo grant e' assente in schema.sql ->
-- default-deny su DUE livelli. E' la garanzia che "A non modifica i
-- dati di B": nessun utente puo' modificare la riga di un altro (nemmeno
-- la propria). L'unico aggiornamento possibile e' da service_role,
-- lato server (server.py), che bypassa la RLS.
-- I test in supabase/tests/ verificano proprio questo.

-- POLICY: (nessuna) eliminazione risultati.
-- COSA PROTEGGE: stessa logica dell'update: nessuna policy di delete per
-- anon/authenticated -> nessun utente puo' cancellare i dati personali
-- degli altri (né i propri). La cancellazione (es. "Pulisci risultati")
-- resta possibile solo a server.py tramite service_role.

-- NOTA: queste garanzie sono verificate dai test in supabase/tests/
-- (rls.test.mjs): A non legge birth_year di B, A non modifica/cancella
-- la riga di B, service_role vede e scrive tutto.

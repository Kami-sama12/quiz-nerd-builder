# Supabase — migrazione dati di Quiz Nerd Builder

I file SQL in questa cartella preparano il passaggio da file JSON
(`quiz-questions.json`, `quiz-results.json`) a Supabase.
**Il progetto attuale continua a funzionare con server.py + JSON:
la migrazione è pronta ma non ancora collegata.**

## Ordine di esecuzione (SQL editor di Supabase)

1. `schema.sql` — tabelle `questions` e `results` + permessi per colonna
2. `policies/20261211150000_enable_rls_all_tables.sql` — RLS su tutte le tabelle
3. `policies/20261211150100_policies_questions.sql` — policy lettura/scrittura domande
4. `policies/20261211150200_policies_results.sql` — policy risultati (dati personali)
5. `views/20261211160000_results_public.sql` — classifica pubblica

(Alternativa: copiare i file in `supabase/migrations/` con lo stesso
ordine e usare `supabase db push`.)

## Endpoint: da server.py a PostgREST

| Oggi (server.py) | Dopo la migrazione | Chiave usata |
|---|---|---|
| `GET /api/questions` | `GET /rest/v1/questions` | anon |
| `GET /api/results` ⚠️ espone birthYear | `GET /rest/v1/results_public` | anon |
| `POST /api/results` | `POST /rest/v1/results` | anon (inserimento) |
| `POST /api/questions`, `.../results/seed\|clear\|delete\|update` | scritture da **server.py** con service_role | service_role |

⚠️ L'endpoint attuale `GET /api/results` restituisce `birthYear` di ogni
giocatore a chiunque: è il motivo per cui esiste la vista `results_public`.

### Esempio curl (classifica)

```sh
# Valori dalla dashboard Supabase (Settings -> API)
export SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
export SUPABASE_ANON_KEY="replace-with-anon-key-from-dashboard"

curl -G "${SUPABASE_URL}/rest/v1/results_public" \
  -H "apikey: ${SUPABASE_ANON_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" \
  --data-urlencode "select=*" \
  --data-urlencode "order=score.desc" \
  --data-urlencode "limit=50"
```

### Esempio JS (sostituisce `fetch('/api/results')`)

```js
const SUPABASE_URL = 'https://YOUR-PROJECT-REF.supabase.co'
const ANON_KEY = 'YOUR-ANON-KEY'   // solo anon key nel browser, MAI service_role

const res = await fetch(
  `${SUPABASE_URL}/rest/v1/results_public?select=*&order=score.desc`,
  { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` } }
)
const results = await res.json()   // senza birth_year
```

## Regole importanti

- **`select=*` solo sulla vista** `results_public`: sulla tabella `results`
  l'anon non ha il permesso su `birth_year` → errore 42501 (è voluto).
- **service_role key solo lato server** (server.py / env), mai nel browser.
- Le env var sono in `.env.example` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
- Nuove tabelle: ricordarsi di rieseguire `enable_rls_all_tables.sql`
  e i grant per colonna se contengono dati personali.

# Politica di sicurezza — Quiz Nerd Builder

## Segnalare una vulnerabilità

Se hai trovato una vulnerabilità o un problema di sicurezza, **non aprire un'issue
pubblica**. Usa il **reporting privato di GitHub** (nessun indirizzo email esposto):

1. Apri il form di segnalazione privata:
   **https://github.com/Kami-sama12/quiz-nerd-builder/security/advisories/new**
   (in alternativa: tab **Security** della repository → **Report a vulnerability**)
2. Compila il form con i dettagli indicati qui sotto.

### Cosa includere nella segnalazione

- **Descrizione** del problema e il suo impatto potenziale
- **Passi per riprodurlo** (endpoint, payload, configurazione necessaria)
- **Versione/commit** affetto, se possibile
- **Eventuali exploit o proof of concept** (senza mettere a rischio dati reali)
- Un **contatto** per follow-up

### Cosa aspettarti

- **Accuse di ricevuta** entro **3 giorni lavorativi**
- **Valutazione e aggiornamenti** entro **14 giorni**
- **Correzione** ragionevole prima della divulgazione pubblica, tipicamente **90 giorni**
- **Riconoscimento** nel changelog, se lo desideri (mai divulgazione prematura)

Chi segnala in buona fede non perseguiterà legalmente per aver testato la
vulnerabilità nel rispetto di queste regole ("safe harbor").

## Versioni supportate

| Versione | Supportata |
|----------|------------|
| main (ultima) | ✅ |
| qualsiasi commit precedente | ❌ |

## Limitazioni note (nota per i segnalatori)

Questi punti sono **noti e già in piano di lavori**, segnalarli ha scarso valore:

- Le API admin (`/api/questions` in scrittura, `/api/results/seed|clear|delete|update`)
  richiedono l'header `Authorization: Bearer <ADMIN_TOKEN>` (implementato in
  `server.py`): senza il token rispondono `401`, e se `ADMIN_TOKEN` è vuoto ogni
  scrittura resta bloccata (fail-safe). Il token va tenuto solo in `.env`
  (gitignore-ato) e usato solo lato server.
- CORS ristretto: `Access-Control-Allow-Origin` è limitato a `ALLOWED_ORIGIN`
  (default `http://localhost:8000`); l'header `Authorization` nei preflight
  OPTIONS non è ancora elencato — sufficiente finché API e app restano
  same-origin (caso ngrok), da estendere in caso di esportazione cross-origin.
- `quiz-results.json` contiene dati personali (nome, anno di nascita): è escluso dal
  repository da `.gitignore`, ma resta un file in chiaro sul disco.
- L'esposizione con ngrok rende il server temporaneamente pubblico: usare solo con
  dati di test.

## Scansione segreti

Prima di ogni push la cronologia viene scansionata con
[gitleaks](https://github.com/gitleaks/gitleaks) tramite l'hook `.githooks/pre-push`.

- Attivazione locale (una volta per clone):
  `git config core.hooksPath .githooks`
- Scansione manuale: `gitleaks git .`
- Se viene trovato un segreto: **non basta cancellarlo da un commit** — la chiave va
  considerata compromessa e **ruotata subito** (revocare e rigenerare), poi ripulire
  la cronologia solo come passaggio successivo.

## Scope

**In scope:** il codice di questo repository (`server.py`, `script.js`, `index.html`, `styles.css`).

**Fuori scope:** vulnerabilità di ngrok, di Python o di terze parti; problemi che
richiedono accesso fisico alla macchina; social engineering.

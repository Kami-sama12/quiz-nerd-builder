# Politica di sicurezza — Quiz Nerd Builder

## Segnalare una vulnerabilità

Se hai trovato una vulnerabilità o un problema di sicurezza, **non aprire un'issue
pubblica**. Segnalalo in modo privato:

1. **Invia un'e-mail** a: `security@example.com`
   *(sostituisci questo indirizzo con il tuo reale prima di pubblicare il repository)*
2. Oppure, se il repository è ospitato su una piattaforma con reporting privato
   (GitHub "Security Advisory" → "Report a vulnerability"), usa quel canale.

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
  **non sono ancora autenticate**: chi raggiunga il server può modificare o cancellare
  i dati. Previsto: autenticazione tramite `ADMIN_TOKEN` (vedi `.env.example`).
- L'header `Access-Control-Allow-Origin: *` è largo: il server è pensato per uso
  locale/sviluppo, non per esposizione diretta su Internet.
- `quiz-results.json` contiene dati personali (nome, anno di nascita): è escluso dal
  repository da `.gitignore`, ma resta un file in chiaro sul disco.
- L'esposizione con ngrok rende il server temporaneamente pubblico: usare solo con
  dati di test.

## Scope

**In scope:** il codice di questo repository (`server.py`, `script.js`, `index.html`, `styles.css`).

**Fuori scope:** vulnerabilità di ngrok, di Python o di terze parti; problemi che
richiedono accesso fisico alla macchina; social engineering.

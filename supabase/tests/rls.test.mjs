// ============================================================
// Test RLS — Quiz Nerd Builder
// Esecuzione:  cd supabase/tests && npm install && npm test
//
// Usa PGlite (Postgres reale compilato in WASM): non serve Docker,
// niente installer, niente progetto Supabase. I ruoli Supabase
// (anon, authenticated, service_role) e auth.uid() vengono creati
// qui come shim fedele alla piattaforma.
//
// Scenari coperti:
//   1. RLS abilitata su tutte le tabelle
//   2. Utente A NON legge i dati privati di B (birth_year)
//   3. Utente A NON modifica né cancella la riga di B
//   4. La classifica pubblica funziona comunque (senza birth_year)
//   5. service_role (lato server) vede e scrive tutto
//   6. La service_role key NON compare in nessun file del repo
// ============================================================

import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = (rel) => readFileSync(join(repoRoot, rel), 'utf8')

// --- utilita' di assert -------------------------------------------------
let pass = 0
let fail = 0
const lines = []
function check(name, cond, detail = '') {
  if (cond) { pass++; lines.push(`  PASS  ${name}`) }
  else { fail++; lines.push(`  FAIL  ${name}${detail ? `  [${detail}]` : ''}`) }
}
// esegue fn() e cattura l'eventuale errore invece di far esplodere il test
async function attempt(fn) {
  try { return { ok: true, res: await fn() } }
  catch (e) { return { ok: false, code: e.code ?? e.message } }
}

// --- setup: ruoli Supabase + shim auth.uid() ----------------------------
const db = new PGlite()
await db.exec(`
  do $$
  begin
    if not exists (select from pg_roles where rolname = 'anon') then
      create role anon nologin;
    end if;
    if not exists (select from pg_roles where rolname = 'authenticated') then
      create role authenticated nologin;
    end if;
    -- su Supabase service_role bypasseggia la RLS: lo replichiamo
    if not exists (select from pg_roles where rolname = 'service_role') then
      create role service_role nologin bypassrls;
    end if;
  end $$;

  create schema if not exists auth;
  -- shim: su Supabase auth.uid() legge il claim JWT della richiesta
  create or replace function auth.uid() returns uuid stable language sql as $fn$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $fn$;
`)

// --- carica il DDL reale del progetto (stessi file della migrazione) ----
await db.exec(read('supabase/schema.sql'))
await db.exec(read('supabase/policies/20261211150000_enable_rls_all_tables.sql'))
await db.exec(read('supabase/policies/20261211150100_policies_questions.sql'))
await db.exec(read('supabase/policies/20261211150200_policies_results.sql'))
await db.exec(read('supabase/views/20261211160000_results_public.sql'))

// --- due utenti di prova: A e B ----------------------------------------
const idA = 'a0000000-0000-4000-8000-00000000000a'
const idB = 'b0000000-0000-4000-8000-00000000000b'
const uidA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'   // auth.uid di A
const uidB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'   // auth.uid di B

await db.exec(`
  insert into public.results (id, name, birth_year, age, score, correct_count, answers_count, game_time, played_at)
  values
    ('${idA}', 'PlayerA', 1990, 36, 12.5, 8, 10, 246, 1784240409814),
    ('${idB}', 'PlayerB', 1985, 41,  9.0, 6, 10, 300, 1784240509814);
  insert into public.questions (id, category, text, choices, correct_index)
  values ('1', 'Test', 'Domanda di prova?', '["a","b","c","d"]'::jsonb, 1);
`)

// esegue fn() impersonando un ruolo (come fa PostgREST col JWT)
async function as(role, uid, fn) {
  await db.query('select set_config($1, $2, false)', ['request.jwt.claim.sub', uid ?? ''])
  await db.exec(`set role ${role}`)
  try { return await fn() } finally { await db.exec('set role postgres') }
}

console.log('\n== 1. RLS abilitata su tutte le tabelle ==')
{
  const r = await db.query(`
    select c.relname, c.relrowsecurity
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  `)
  for (const row of r.rows) {
    check(`RLS attiva su ${row.relname}`, row.relrowsecurity === true)
  }
  check('tabelle esistenti = 2 (questions, results)', r.rows.length === 2, `trovate: ${r.rows.length}`)
}

console.log('\n== 2. A NON legge i dati privati di B ==')
{
  // birth_year di B come anon (chiave pubblica nel browser)
  const anon = await as('anon', null, () =>
    attempt(() => db.query('select birth_year from public.results where id = $1', [idB])))
  check('anon non legge birth_year di B (42501)', !anon.ok && anon.code === '42501', `code=${anon.code}`)

  // birth_year di B come utente autenticato A
  const a = await as('authenticated', uidA, () =>
    attempt(() => db.query('select birth_year from public.results where id = $1', [idB])))
  check('A autenticato non legge birth_year di B (42501)', !a.ok && a.code === '42501', `code=${a.code}`)

  // la vista pubblica non contiene proprio la colonna
  const cols = await db.query(`
    select column_name from information_schema.columns where table_name = 'results_public'
  `)
  const colNames = cols.rows.map((r) => r.column_name)
  check('vista results_public senza birth_year', !colNames.includes('birth_year'), colNames.join(','))
}

console.log('\n== 3. A NON modifica né cancella la riga di B ==')
{
  // A prova ad alterare il punteggio di B
  const upd = await as('authenticated', uidA, () =>
    attempt(() => db.query('update public.results set score = 999 where id = $1', [idB])))
  let row = (await db.query('select score, name from public.results where id = $1', [idB])).rows[0]
  check('update di B da A lascia la riga invariata',
    Number(row.score) === 9.0 && row.name === 'PlayerB',
    `score=${row.score} (tentativo: ${upd.ok ? 'eseguito' : 'bloccato ' + upd.code})`)

  // A prova a cancellare la riga di B
  const del = await as('authenticated', uidA, () =>
    attempt(() => db.query('delete from public.results where id = $1', [idB])))
  const cnt = (await db.query('select count(*)::int as n from public.results where id = $1', [idB])).rows[0]
  check('delete di B da A non rimuove la riga', cnt.n === 1, `rimaste ${cnt.n} (tentativo: ${del.ok ? 'eseguito' : 'bloccato ' + del.code})`)

  // anche anon non deve poter toccare i risultati
  const anonUpd = await as('anon', null, () =>
    attempt(() => db.query('update public.results set score = 999 where id = $1', [idB])))
  row = (await db.query('select score from public.results where id = $1', [idB])).rows[0]
  check('update di B da anon lascia la riga invariata',
    Number(row.score) === 9.0, `score=${row.score} (tentativo: ${anonUpd.ok ? 'eseguito' : 'bloccato ' + anonUpd.code})`)

  // al livello dei permessi: authenticated non ha grant di update/delete
  const canUpd = await db.query(`select has_table_privilege('authenticated', 'public.results', 'update') as u,
                                        has_table_privilege('authenticated', 'public.results', 'delete') as d`)
  check('grant update/delete su results solo per service_role',
    canUpd.rows[0].u === false && canUpd.rows[0].d === false)
}

console.log('\n== 4. La classifica pubblica funziona (senza birth_year) ==')
{
  const board = await as('anon', null, () =>
    attempt(() => db.query('select id, name, score from public.results_public')))
  check('anon legge la classifica (2 righe)', board.ok && board.res.rows.length === 2, `code=${board.code}`)

  const own = await as('authenticated', uidA, () =>
    attempt(() => db.query('select name, score from public.results_public where id = $1', [idA])))
  check('A vede la propria riga nella classifica', own.ok && own.res.rows.length === 1)

  // il flusso di gioco: anon salva il proprio risultato
  const ins = await as('anon', null, () =>
    attempt(() => db.query(`
      insert into public.results (name, birth_year, age, score, correct_count, answers_count, game_time, played_at)
      values ('PlayerC', 2000, 26, 5.0, 4, 10, 120, 1784240609814) returning id
    `)))
  check('anon inserisce il proprio risultato (flusso di gioco)', ins.ok && ins.res.rows.length === 1, `code=${ins.code}`)
}

console.log('\n== 5. service_role (lato server) vede e scrive tutto ==')
{
  const all = await as('service_role', null, () =>
    attempt(() => db.query('select birth_year from public.results order by birth_year')))
  check('service_role legge birth_year di tutti', all.ok && all.res.rows.length === 3, `code=${all.code}`)

  const wr = await as('service_role', null, () =>
    attempt(() => db.query('update public.results set score = score where id = $1', [idB])))
  check('service_role puo\' modificare (per la manutenzione admin)', wr.ok, `code=${wr.code}`)
}

console.log('\n== 6. La service_role key non arriva mai al client ==')
{
  // pattern di chiavi Supabase (costruiti per non auto-combinarsi)
  const patterns = [
    ['Supabase service key', /sb_secret_[A-Za-z0-9_-]{10,}/],
    ['JWT firmato (eyJ...)', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
    ['assegnazione SERVICE_ROLE_KEY', /SERVICE_ROLE_KEY\s*[:=]\s*["'][^"']{10,}["']/i],
  ]
  const tracked = execSync('git ls-files', { cwd: repoRoot, encoding: 'utf8' })
    .split('\n').filter(Boolean)
    .filter((f) => !f.startsWith('supabase/tests/'))   // il test contiene i pattern

  const offenders = []
  for (const file of tracked) {
    const content = readFileSync(join(repoRoot, file), 'utf8')
    for (const [label, re] of patterns) {
      if (re.test(content)) offenders.push(`${file} (${label})`)
    }
  }
  check(`${tracked.length} file tracciati senza chiavi service_role`, offenders.length === 0, offenders.join(', '))

  // .env (dove vivra' la service key) e' gitignore-ato: non puo' finire nel repo
  const gitignore = read('.gitignore').split('\n').map((l) => l.trim())
  check('.env e\' in .gitignore', gitignore.includes('.env'))

  // i file che il browser riceve davvero
  const clientFiles = ['index.html', 'script.js', 'styles.css', 'quiz-questions.json']
  const clientClean = clientFiles.every((f) => {
    const c = read(f)
    return !patterns.some(([, re]) => re.test(c))
  })
  check('file serviti al browser puliti', clientClean)
}

// --- esito --------------------------------------------------------------
console.log(`\n${lines.join('\n')}`)
console.log(`\nRisultato: ${pass} passati, ${fail} falliti\n`)
await db.close()
process.exit(fail > 0 ? 1 : 0)

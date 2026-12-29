// Baza PostgreSQL. Bez DATABASE_URL działa PGlite, czyli ten sam PostgreSQL w pliku, wystarczający do testów na jednym komputerze.
import { mkdir } from 'node:fs/promises';
import { conf } from './config.js';

const SCHEMA = `
create table if not exists users (id uuid primary key default gen_random_uuid(), email text not null unique, pass text not null, verified_at timestamptz, created_at timestamptz not null default now(), consent_version text not null, consent_at timestamptz not null);
create table if not exists sessions (hash text primary key, user_id uuid not null references users on delete cascade, expires_at timestamptz not null);
create table if not exists tokens (hash text primary key, user_id uuid not null references users on delete cascade, kind text not null, expires_at timestamptz not null);
create table if not exists cvs (user_id uuid not null references users on delete cascade, id text not null, name text not null, data jsonb not null, rev integer not null default 1, updated_at timestamptz not null default now(), primary key (user_id, id));
create table if not exists matches (user_id uuid not null references users on delete cascade, day date not null, n integer not null, primary key (user_id, day));
create index if not exists sessions_user on sessions (user_id);
create index if not exists tokens_user on tokens (user_id);`;

let run, close;
export async function open(dir = conf.dataDir) {
  if (conf.databaseUrl) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: conf.databaseUrl, max: 8, connectionTimeoutMillis: 15000 });
    pool.on('error', e => console.error('Baza:', e.code || e.name));
    run = (q, p) => pool.query(q, p); close = () => pool.end();
    await pool.query(SCHEMA);
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    if (dir !== 'memory://') await mkdir(dir, { recursive: true });
    const db = await PGlite.create(dir);
    run = (q, p) => db.query(q, p); close = () => db.close();
    await db.exec(SCHEMA);
  }
}
export const sql = async (q, ...p) => (await run(q, p)).rows;
export const one = async (q, ...p) => (await sql(q, ...p))[0];
export const shut = () => close?.();
// Sprzątanie: wygasłe sesje i linki, konta niepotwierdzone przez 7 dni, stare liczniki.
export async function tidy() {
  await sql('delete from sessions where expires_at < now()'); await sql('delete from tokens where expires_at < now()');
  await sql("delete from users where verified_at is null and created_at < now() - interval '7 days'"); await sql("delete from matches where day < current_date - 7");
}

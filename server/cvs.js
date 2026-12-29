// CV zapisane na koncie. Numer wersji (rev) chroni przed nadpisaniem zmian z innej karty lub urządzenia.
import { conf } from './config.js';
import { need } from './auth.js';
import { one, sql } from './db.js';
import { body, fail, limit } from './http.js';

const ID = /^(main|j[a-z0-9]{1,20})$/;
export const list = async req => ({ cvs: await sql('select id, name, rev, updated_at from cvs where user_id = $1 order by updated_at desc', (await need(req)).id) });
export async function item(req, res, id) {
  const me = await need(req); if (!ID.test(id)) fail(404, 'none');
  if (req.method === 'GET') return await one('select id, name, rev, data from cvs where user_id = $1 and id = $2', me.id, id) || fail(404, 'none');
  if (req.method === 'DELETE') { await sql('delete from cvs where user_id = $1 and id = $2', me.id, id); return { ok: true }; }
  if (req.method !== 'PUT') fail(405, 'method');
  limit('save ' + me.id, 600, 10);
  const b = await body(req, 2.5e6), name = typeof b.name === 'string' && b.name.trim().slice(0, 80) || 'CV', rev = Number.isInteger(b.rev) ? b.rev : 0;
  if (b.data?.v !== 2 || typeof b.data.vers !== 'object') fail(400, 'bad');
  const data = JSON.stringify(b.data).replace(/\\u0000/g, '');
  if (!rev) {
    if ((await one('select count(*)::int as n from cvs where user_id = $1', me.id)).n >= conf.cvsPerUser) fail(409, 'many', { max: conf.cvsPerUser });
    const row = await one('insert into cvs (user_id, id, name, data) values ($1, $2, $3, $4::jsonb) on conflict do nothing returning rev', me.id, id, name, data);
    return row || fail(409, 'conflict');
  }
  return await one('update cvs set name = $3, data = $4::jsonb, rev = rev + 1, updated_at = now() where user_id = $1 and id = $2 and rev = $5 returning rev', me.id, id, name, data, rev) || fail(409, 'conflict');
}

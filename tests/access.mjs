import { PGlite } from '@electric-sql/pglite'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('Supabase 权限及重复提交', async () => {
  const pg = new PGlite()
  const id = (n) => '00000000-0000-4000-8000-00000000000' + n
  const as = async (n) =>
    pg.exec(
      'reset role; set role ' +
        (n ? 'authenticated' : 'anon') +
        "; set app.uid='" +
        id(n) +
        "'",
    )
  try {
    await pg.exec(`create role authenticated; create role anon;create schema auth;
 create table auth.users(id uuid primary key, email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
 grant usage on schema auth to authenticated,anon;
 insert into auth.users values ('${id(1)}','learner@wordmark.example.com',now()),('${id(2)}','reader@wordmark.example.com',now());`)
    await pg.exec(fs.readFileSync('supabase.sql', 'utf8'))
    const insert =
      "insert into checkins(id,book,lo,hi,items) values ('" +
      id(5) +
      "','cet4',1,20,'" +
      JSON.stringify(Array(20).fill({})) +
      "')"
    await as(1)
    await pg.exec(insert)
    await assert.rejects(pg.exec(insert))
    await pg.exec(
      `insert into progress values('cet6',1,'2026-12-15'),('cet6',4,'2026-12-16'),('cet4',0,'2026-12-16');
       insert into progress values('cet6',5,'2026-12-16') on conflict(book,studied_on) do update set position=excluded.position`,
    )
    await assert.rejects(pg.exec("insert into likes values('" + id(5) + "')"))
    await as(2)
    assert.deepEqual(
      (
        await pg.query('select position from progress order by studied_on,book')
      ).rows.map((r) => r.position),
      [1, 0, 5],
    )
    await assert.rejects(
      pg.exec("insert into progress values('cet6',1,'2026-12-17')"),
    )
    assert.equal((await pg.query('select * from checkins')).rows.length, 1)
    await pg.exec(
      "insert into likes values('" +
        id(5) +
        "'); insert into replies(entry,body) values('" +
        id(5) +
        "','加油')",
    )
    await assert.rejects(pg.exec(insert.replace(id(5), id(6))))
    await assert.rejects(pg.exec("update checkins set items='[]'"))
    assert.equal(
      (await pg.query("update checkins set note='bad'")).affectedRows,
      0,
    )
    await as(1)
    assert.equal((await pg.query('select * from replies')).rows[0].body, '加油')
    await pg.exec(insert.replace(id(5), id(7)).replace('cet4', 'ix52'))
    await pg.exec("insert into progress values('ix11',2,'2026-12-16')")
    await assert.rejects(pg.exec("insert into progress values('ix53',2,'2026-12-16')"))
    await as(3)
    assert.equal((await pg.query('select * from checkins')).rows.length, 0)
    await as(0)
    await assert.rejects(pg.exec('select * from checkins'))
  } finally {
    await pg.close()
  }
})

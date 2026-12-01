import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
let db: PGlite;
const owner = "00000000-0000-4000-8000-000000000001";
const stranger = "00000000-0000-4000-8000-000000000002";
async function asUser<T>(id: string, sql: string, params: unknown[] = []) {
  await db.exec(
    `set role authenticated; select set_config('request.jwt.claim.sub','${id}',false);`,
  );
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,public to authenticated,anon; grant execute on function auth.uid() to authenticated;
 create schema realtime;
 create table realtime.messages(topic text,payload jsonb,event text,is_private boolean);
 alter table realtime.messages enable row level security;
 grant usage on schema realtime to authenticated;
 grant select on realtime.messages to authenticated;
 create function realtime.topic() returns text language sql stable as $$select current_setting('realtime.topic',true)$$;
 create function realtime.send(payload jsonb,event text,topic text,is_private boolean) returns void language sql as $$insert into realtime.messages values(topic,payload,event,is_private)$$;

 `);
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  await db.query("insert into private.owner_account(email) values($1)", [
    "owner@example.test",
  ]);
  await db.query(
    `insert into auth.users values($1,'owner@example.test','{"provider":"google"}','{"email_verified":true,"name":"Owner"}')`,
    [owner],
  );
}, 60000);
afterAll(async () => {
  await db?.close();
});
describe("isolated PostgreSQL foundation and core operations", () => {
  it("binds verified Google owner and denies unapproved or unverified accounts", async () => {
    expect(
      (await asUser(owner, "select * from public.profiles")).rows,
    ).toHaveLength(1);
    await expect(
      db.query(
        `insert into auth.users values($1,'stranger@example.test','{"provider":"google"}','{"email_verified":true}')`,
        [stranger],
      ),
    ).rejects.toThrow("Account is not allowed");
    await expect(
      db.query(
        `insert into auth.users values($1,'owner@example.test','{"provider":"email"}','{"email_verified":true}')`,
        [stranger],
      ),
    ).rejects.toThrow("Only the approved Google identity");
    await expect(
      db.query(
        `insert into auth.users values($1,'owner@example.test','{"provider":"google"}','{"email_verified":false}')`,
        [stranger],
      ),
    ).rejects.toThrow("Only the approved Google identity");
  });
  it("blocks anonymous reads and non-owner RPC and all direct writes", async () => {
    await db.exec("set role anon");
    try {
      await expect(db.query("select * from public.tasks")).rejects.toThrow(
        "permission denied",
      );
    } finally {
      await db.exec("reset role");
    }
    expect(
      (await asUser(stranger, "select * from public.profiles")).rows,
    ).toHaveLength(0);
    await expect(
      asUser(stranger, `select public.create_project('Forbidden')`),
    ).rejects.toThrow("Not authorized");
    await expect(
      asUser(
        owner,
        `insert into public.projects(user_id,name,position) values($1,'Bypass',1)`,
        [owner],
      ),
    ).rejects.toThrow("permission denied");
  });
  it("creates project plus default section atomically and assigns project tasks to first section", async () => {
    const project = (
      await asUser<{ id: string }>(
        owner,
        `select public.create_project('Foundation') as id`,
      )
    ).rows[0].id;
    const task = (
      await asUser<{ id: string }>(
        owner,
        `select public.save_task($1::jsonb) as id`,
        [JSON.stringify({ title: "First", project_id: project, priority: 1 })],
      )
    ).rows[0].id;
    const { rows } = await asUser<{ section_id: string }>(
      owner,
      "select section_id from public.tasks where id=$1",
      [task],
    );
    expect(rows[0].section_id).toBeTruthy();
    expect(
      (
        await asUser(
          owner,
          "select * from public.sections where project_id=$1",
          [project],
        )
      ).rows,
    ).toHaveLength(1);
    expect(
      (await asUser(stranger, "select * from public.tasks")).rows,
    ).toHaveLength(0);
  });
  it("completion/restore preserves UUID, attributes and ranks; stale updates fail", async () => {
    const id = (
      await asUser<{ id: string }>(
        owner,
        `select public.save_task($1::jsonb) as id`,
        [
          JSON.stringify({
            title: "Durable",
            due_date: "2026-12-01",
            priority: 2,
          }),
        ],
      )
    ).rows[0].id;
    const original = (
      await db.query<{ updated_at: string }>(
        "select * from public.tasks where id=$1",
        [id],
      )
    ).rows[0];
    const ranks = (
      await db.query(
        "select * from public.task_positions where task_id=$1 order by id",
        [id],
      )
    ).rows;
    await asUser(owner, "select public.set_task_completed($1,true,$2)", [
      id,
      original.updated_at,
    ]);
    const complete = (
      await db.query<{
        updated_at: string;
        completed_at: string;
        status: string;
      }>("select * from public.tasks where id=$1", [id])
    ).rows[0];
    expect(complete.status).toBe("completed");
    expect(complete.completed_at).toBeTruthy();
    await expect(
      asUser(owner, "select public.set_task_completed($1,false,$2)", [
        id,
        original.updated_at,
      ]),
    ).rejects.toThrow("Task changed");
    await asUser(owner, "select public.set_task_completed($1,false,$2)", [
      id,
      complete.updated_at,
    ]);
    const restored = (
      await db.query<{ status: string; completed_at: null }>(
        "select * from public.tasks where id=$1",
        [id],
      )
    ).rows[0];
    expect(restored.status).toBe("todo");
    expect(restored.completed_at).toBeNull();
    expect(
      (
        await db.query(
          "select * from public.task_positions where task_id=$1 order by id",
          [id],
        )
      ).rows,
    ).toEqual(ranks);
  });
  it("rolls back invalid label assignments and cascades task dependencies on deletion", async () => {
    const label = (
      await asUser<{ id: string }>(
        owner,
        `select public.save_label('Work') as id`,
      )
    ).rows[0].id;
    await expect(
      asUser(owner, `select public.save_label(' work ')`),
    ).rejects.toThrow("duplicate key");
    await expect(
      asUser(owner, "select public.save_task($1::jsonb)", [
        JSON.stringify({ title: "Must rollback", label_ids: [stranger] }),
      ]),
    ).rejects.toThrow("Invalid label");
    expect(
      (await db.query(`select * from public.tasks where title='Must rollback'`))
        .rows,
    ).toHaveLength(0);
    const id = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_task($1::jsonb) as id",
        [JSON.stringify({ title: "Delete me", label_ids: [label] })],
      )
    ).rows[0].id;
    const task = (
      await db.query<{ updated_at: string }>(
        "select updated_at from public.tasks where id=$1",
        [id],
      )
    ).rows[0];
    await asUser(owner, "select public.delete_task($1,$2)", [
      id,
      task.updated_at,
    ]);
    expect(
      (
        await db.query("select * from public.task_positions where task_id=$1", [
          id,
        ])
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query("select * from public.task_labels where task_id=$1", [
          id,
        ])
      ).rows,
    ).toHaveLength(0);
    expect(
      (await db.query("select * from public.labels where id=$1", [label])).rows,
    ).toHaveLength(1);
  });
  it("reorders within priority and cross-date moves preserve time, project, and reminder", async () => {
    const create = async (title: string, priority: number) =>
      (
        await asUser<{ id: string }>(
          owner,
          "select public.save_task($1::jsonb) as id",
          [
            JSON.stringify({
              title,
              priority,
              due_date: "2026-12-01",
              due_time: "09:30",
            }),
          ],
        )
      ).rows[0].id;
    const a = await create("Move A", 1),
      b = await create("Move B", 1),
      low = await create("Move low", 4);
    const version = async (id: string) =>
      (
        await db.query<{ updated_at: string }>(
          "select updated_at from tasks where id=$1",
          [id],
        )
      ).rows[0].updated_at;
    await asUser(owner, "select public.move_task($1,$2,$3,$4,$5)", [
      b,
      "daily",
      "2026-12-01",
      a,
      await version(b),
    ]);
    const positions = (
      await db.query<{ task_id: string; position: number }>(
        "select task_id,position from task_positions where context_type='daily' and context_key='2026-12-01'",
      )
    ).rows;
    expect(
      Number(positions.find((p) => p.task_id === b)!.position),
    ).toBeLessThan(Number(positions.find((p) => p.task_id === a)!.position));
    await asUser(owner, "select public.move_task($1,$2,$3,$4,$5)", [
      low,
      "daily",
      "2026-12-01",
      a,
      await version(low),
    ]);
    expect(
      (
        await db.query<{ priority: number }>(
          "select priority from tasks where id=$1",
          [low],
        )
      ).rows[0].priority,
    ).toBe(4);
    await db.query(
      "insert into reminders(task_id,reminder_date,status) values($1,'2026-12-03','date_only')",
      [b],
    );
    await asUser(owner, "select public.move_task($1,$2,$3,$4,$5)", [
      b,
      "daily",
      "2026-12-02",
      null,
      await version(b),
    ]);
    const moved = (
      await db.query<{ due_date: string; due_time: string }>(
        "select due_date::text,due_time::text from tasks where id=$1",
        [b],
      )
    ).rows[0];
    expect(moved.due_date).toBe("2026-12-02");
    expect(moved.due_time).toBe("09:30:00");
    expect(
      (
        await db.query<{ d: string }>(
          "select reminder_date::text as d from reminders where task_id=$1",
          [b],
        )
      ).rows[0].d,
    ).toBe("2026-12-03");
    expect(
      (
        await db.query(
          "select * from task_positions where task_id=$1 and context_type='daily' and context_key='2026-12-01'",
          [b],
        )
      ).rows,
    ).toHaveLength(0);
  });
  it("preserves at least one section; section/project deletion cascades without deleting shared resources", async () => {
    const pid = (
      await asUser<{ id: string }>(
        owner,
        "select public.create_project('Cascade') as id",
      )
    ).rows[0].id;
    const first = (
      await db.query<{ id: string }>(
        "select id from sections where project_id=$1",
        [pid],
      )
    ).rows[0].id;
    await expect(
      asUser(owner, "select public.delete_section($1)", [first]),
    ).rejects.toThrow("Keep at least one section");
    const second = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_section($1,'Second') as id",
        [pid],
      )
    ).rows[0].id;
    const task = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_task($1::jsonb) as id",
        [
          JSON.stringify({
            title: "Cascade me",
            project_id: pid,
            section_id: second,
          }),
        ],
      )
    ).rows[0].id;
    await asUser(owner, "select public.delete_section($1)", [second]);
    expect(
      (await db.query("select * from tasks where id=$1", [task])).rows,
    ).toHaveLength(0);
    const rid = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_resource('Shared','https://example.test/a') as id",
      )
    ).rows[0].id;
    await asUser(owner, "select public.place_resource($1,$2)", [rid, pid]);
    await asUser(owner, "select public.place_resource($1)", [rid]);
    await asUser(owner, "select public.change_project($1,null,null,true)", [
      pid,
    ]);
    expect(
      (await db.query("select * from resources where id=$1", [rid])).rows,
    ).toHaveLength(1);
    expect(
      (
        await db.query(
          "select * from resource_placements where resource_id=$1",
          [rid],
        )
      ).rows,
    ).toHaveLength(1);
  });
  it("normalizes resource authority, prevents duplicates, and preserves placements on archive", async () => {
    const id = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_resource('Site','HTTPS://EXAMPLE.TEST:443/b') as id",
      )
    ).rows[0].id;
    await expect(
      asUser(
        owner,
        "select public.save_resource('Duplicate','https://example.test/b')",
      ),
    ).rejects.toThrow("duplicate key");
    await expect(
      asUser(
        owner,
        "select public.save_resource('Unsafe','javascript:alert(1)')",
      ),
    ).rejects.toThrow("Invalid HTTP(S)");
    await asUser(owner, "select public.place_resource($1)", [id]);
    await asUser(owner, "select public.place_resource($1)", [id]);
    expect(
      (
        await db.query(
          "select * from resource_placements where resource_id=$1",
          [id],
        )
      ).rows,
    ).toHaveLength(1);
    await asUser(owner, "select public.change_resource($1,true)", [id]);
    expect(
      (
        await db.query(
          "select * from resource_placements where resource_id=$1",
          [id],
        )
      ).rows,
    ).toHaveLength(1);
    await asUser(owner, "select public.change_resource($1,false)", [id]);
    await asUser(owner, "select public.change_resource($1,null,true)", [id]);
    expect(
      (
        await db.query(
          "select * from resource_placements where resource_id=$1",
          [id],
        )
      ).rows,
    ).toHaveLength(0);
  });
  it("resolves DST gaps/folds and stores independent date-only/timed reminders", async () => {
    const resolve = async (day: string, time: string, zone: string) =>
      (
        await db.query<{ value: string }>(
          "select private.resolve_local_time($1::date,$2::time,$3)::text as value",
          [day, time, zone],
        )
      ).rows[0].value;
    expect(await resolve("2026-11-01", "01:30", "America/Chicago")).toContain(
      "2026-11-01 06:30:00",
    );
    expect(await resolve("2026-03-08", "02:30", "America/Chicago")).toContain(
      "2026-03-08 08:00:00",
    );
    expect(await resolve("2026-01-15", "09:00", "Asia/Taipei")).toContain(
      "2026-01-15 01:00:00",
    );
    const payload = {
      title: "Independent reminder",
      due_date: "2027-01-01",
      reminder_date: "2027-01-03",
      reminder_time: null,
    };
    const id = (
      await asUser<{ id: string }>(
        owner,
        "select public.save_task($1::jsonb) as id",
        [JSON.stringify(payload)],
      )
    ).rows[0].id;
    const reminder = (
      await db.query<{
        status: string;
        scheduled_at: null;
        generation: number;
      }>("select * from reminders where task_id=$1", [id])
    ).rows[0];
    expect(reminder.status).toBe("date_only");
    expect(reminder.scheduled_at).toBeNull();
    const t = (
      await db.query<{ updated_at: string }>(
        "select updated_at from tasks where id=$1",
        [id],
      )
    ).rows[0];
    await asUser(owner, "select public.save_task($1::jsonb)", [
      JSON.stringify({
        ...payload,
        id,
        updated_at: t.updated_at,
        due_date: "2027-01-02",
      }),
    ]);
    expect(
      (
        await db.query<{ generation: number }>(
          "select generation from reminders where task_id=$1",
          [id],
        )
      ).rows[0].generation,
    ).toBe(reminder.generation);
    const fresh = (
      await db.query<{ updated_at: string }>(
        "select updated_at from tasks where id=$1",
        [id],
      )
    ).rows[0];
    await asUser(owner, "select public.save_task($1::jsonb)", [
      JSON.stringify({
        ...payload,
        id,
        updated_at: fresh.updated_at,
        reminder_time: "09:00",
      }),
    ]);
    expect(
      Number(
        (
          await db.query<{ generation: number }>(
            "select generation from reminders where task_id=$1",
            [id],
          )
        ).rows[0].generation,
      ),
    ).toBe(Number(reminder.generation) + 1);
  });
  it("authorizes only the owner for payload-free private invalidations", async () => {
    await db.exec(
      "select set_config('realtime.topic','orbit:workspace',false)",
    );
    const messages = (
      await asUser<{ payload: unknown; is_private: boolean }>(
        owner,
        "select payload,is_private from realtime.messages",
      )
    ).rows;
    expect(messages.length).toBeGreaterThan(0);
    expect(
      messages.every((m) => JSON.stringify(m.payload) === "{}" && m.is_private),
    ).toBe(true);
    expect(
      (await asUser(stranger, "select * from realtime.messages")).rows,
    ).toHaveLength(0);
    await db.exec("select set_config('realtime.topic','other-channel',false)");
    expect(
      (await asUser(owner, "select * from realtime.messages")).rows,
    ).toHaveLength(0);
  });
  it("has RLS on every exposed application table and no anonymous function grants", async () => {
    const tables = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname,relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r'`,
    );
    expect(tables.rows.length).toBe(10);
    expect(tables.rows.every((t) => t.relrowsecurity)).toBe(true);
    for (const table of tables.rows)
      expect(
        (await asUser(stranger, `select * from public.${table.relname}`)).rows,
      ).toHaveLength(0);
    await db.exec("set role anon");
    try {
      await expect(
        db.query(`select public.create_project('Forbidden')`),
      ).rejects.toThrow("permission denied");
    } finally {
      await db.exec("reset role");
    }
  });
});

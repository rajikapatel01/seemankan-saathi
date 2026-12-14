import type { Db, Q } from "./db";
import { hashPassword } from "./password";
import { buildSeed } from "./seed";

const DDL = `
create table if not exists users (
  id text primary key,
  username text unique not null,
  pass_hash text not null,
  name text not null,
  role text not null check (role in ('patwari','tehsildar')),
  post text not null
);

create table if not exists applications (
  id text primary key,
  applicant_name text not null,
  father_name text not null,
  mobile text not null,
  village text not null,
  halka text not null,
  khasra_no text not null,
  area_ha double precision not null,
  category text not null,
  reason text not null,
  statement text not null,
  fee_paid boolean not null,
  challan_no text,
  crop_standing boolean not null default false,
  documents jsonb not null,
  neighbours jsonb not null,
  stage text not null check (stage in ('scrutiny','notice','field','decision','closed')),
  status text not null check (status in ('pending','with_applicant','approved','rejected')),
  rework boolean not null default false,
  scrutiny jsonb,
  notice jsonb,
  field jsonb,
  decision jsonb,
  submitted_at timestamptz not null,
  due_at timestamptz not null,
  updated_at timestamptz not null,
  closed_at timestamptz,
  version integer not null default 1
);

-- Append-only history. The app never updates or deletes rows here.
create table if not exists events (
  id serial primary key,
  application_id text not null references applications(id) on delete cascade,
  at timestamptz not null default now(),
  actor_name text not null,
  actor_role text not null,
  action text not null,
  from_stage text,
  to_stage text,
  note text not null default '',
  ai text not null default 'none' check (ai in ('none','used','edited'))
);
create index if not exists events_app_idx on events (application_id, at);

-- One row per AI request, for the impact page and for accountability.
create table if not exists ai_calls (
  id serial primary key,
  application_id text not null,
  task text not null,
  user_id text not null,
  at timestamptz not null default now(),
  ms integer not null,
  ok boolean not null
);
`;

export const DEMO_PASSWORD = "demo1234";

async function seed(q: Q) {
  const pass = hashPassword(DEMO_PASSWORD);
  await q.query(
    `insert into users (id, username, pass_hash, name, role, post) values
      ('u_patwari', 'patwari', $1, 'रमेश अहिरवार', 'patwari', 'पटवारी, हल्का क्र. 23'),
      ('u_tehsildar', 'tehsildar', $1, 'सुनीता वर्मा', 'tehsildar', 'तहसीलदार, हुज़ूर')
     on conflict (id) do nothing`,
    [pass],
  );

  const { applications, events } = buildSeed(new Date());
  await q.query(
    `insert into applications
     select * from jsonb_populate_recordset(null::applications, $1::jsonb)
     on conflict (id) do nothing`,
    [JSON.stringify(applications)],
  );
  await q.query(
    `insert into events (application_id, at, actor_name, actor_role, action, from_stage, to_stage, note, ai)
     select application_id, at, actor_name, actor_role, action, from_stage, to_stage, note, ai
     from jsonb_to_recordset($1::jsonb) as x(
       application_id text, at timestamptz, actor_name text, actor_role text,
       action text, from_stage text, to_stage text, note text, ai text)
     order by at`,
    [JSON.stringify(events)],
  );
}

export async function ensureSchema(db: Db) {
  // One statement per call: PGlite's query() does not accept several at once.
  for (const statement of DDL.split(/;\s*\n/)) {
    if (statement.trim()) await db.query(statement);
  }
  await db.tx(async (q) => {
    // Two cold serverless instances may start together; only one may seed.
    await q.query("select pg_advisory_xact_lock(7129)");
    const [{ n }] = await q.query<{ n: number }>("select count(*)::int as n from applications");
    if (n === 0) await seed(q);
  });
}

/** Demo only: wipe all cases and history and load the sample data again. */
export async function resetDemo(db: Db) {
  await db.tx(async (q) => {
    await q.query("select pg_advisory_xact_lock(7129)");
    await q.query("truncate applications, events, ai_calls restart identity");
    await seed(q);
  });
}

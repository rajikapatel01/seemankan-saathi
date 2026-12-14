/**
 * One tiny database interface with two drivers behind it:
 *  - DATABASE_URL set  -> real Postgres (Neon in production) through `pg`
 *  - DATABASE_URL unset -> PGlite, Postgres compiled to WASM, stored in ./.data
 * so `npm run dev` works on a fresh clone with no database to install, while
 * the SQL that runs is the same in both.
 */
import { ensureSchema } from "./schema";

export interface Q {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

export interface Db extends Q {
  tx<T>(fn: (q: Q) => Promise<T>): Promise<T>;
}

const g = globalThis as { __seemankanDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!g.__seemankanDb) {
    g.__seemankanDb = init().catch((e) => {
      g.__seemankanDb = undefined;
      throw e;
    });
  }
  return g.__seemankanDb;
}

async function init(): Promise<Db> {
  const db = process.env.DATABASE_URL ? await pgDb(process.env.DATABASE_URL) : await pgliteDb();
  await ensureSchema(db);
  return db;
}

async function pgDb(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 5 });
  return {
    async query<T>(text: string, params?: unknown[]) {
      return (await pool.query(text, params)).rows as T[];
    },
    async tx<T>(fn: (q: Q) => Promise<T>) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn({
          async query<R>(text: string, params?: unknown[]) {
            return (await client.query(text, params)).rows as R[];
          },
        });
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function pgliteDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  // Serverless filesystems are read-only, so fall back to memory there.
  const inMemory = Boolean(process.env.VERCEL);
  if (!inMemory) (await import("node:fs")).mkdirSync("./.data", { recursive: true });
  const lite = new PGlite(inMemory ? "memory://" : "./.data/pglite");
  return {
    async query<T>(text: string, params?: unknown[]) {
      return (await lite.query(text, params as never[])).rows as T[];
    },
    tx<T>(fn: (q: Q) => Promise<T>) {
      return lite.transaction((t) =>
        fn({
          async query<R>(text: string, params?: unknown[]) {
            return (await t.query(text, params as never[])).rows as R[];
          },
        }),
      ) as Promise<T>;
    },
  };
}

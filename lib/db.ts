import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { serverEnv } from "./env";

/**
 * A single pg Pool per process. In Next.js dev mode the module is reloaded on
 * changes, so we cache on globalThis to avoid leaking connections.
 */
declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

function createPool(): Pool {
  if (!serverEnv.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Database features are unavailable until it is configured.",
    );
  }
  return new Pool({
    connectionString: serverEnv.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl:
      serverEnv.NODE_ENV === "production" && !serverEnv.DATABASE_URL.includes("sslmode=disable")
        ? { rejectUnauthorized: false }
        : undefined,
  });
}

export function getPool(): Pool {
  if (!globalThis.__pgPool) {
    globalThis.__pgPool = createPool();
  }
  return globalThis.__pgPool;
}

/** Parameterized query helper. Always use this — never concatenate SQL. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: readonly unknown[],
): Promise<QueryResult<T>> {
  const pool = getPool();
  const start = Date.now();
  try {
    const res = await pool.query<T>(text, params as unknown[]);
    const duration = Date.now() - start;
    if (duration > 500 && serverEnv.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.warn(`[db] slow query (${duration}ms): ${text.slice(0, 120)}`);
    }
    return res;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[db] query failed:", text.slice(0, 200), err);
    throw err;
  }
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: readonly unknown[],
): Promise<T | null> {
  const res = await query<T>(text, params);
  return res.rows[0] ?? null;
}

import pg from "pg";

let pool: pg.Pool | null = null;

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1|\[::1\])[:/]|^postgres(ql)?:\/\/(localhost|127\.0\.0\.1)?[:/]/.test(url) || !url.includes("@");

/**
 * Opens the connection pool and checks it works. Anything but a local database is
 * encrypted. Pass Supabase's CA certificate to also verify who answers.
 */
export async function connectDatabase(url: string, caCert?: string): Promise<void> {
  const ssl = isLocal(url) ? false : caCert ? { ca: caCert } : { rejectUnauthorized: false };
  // sslmode in the address would override the choice above.
  const connectionString = url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
  pool = new pg.Pool({ connectionString, ssl, max: 10, connectionTimeoutMillis: 5000 });
  pool.on("error", (error) => console.error("[database] idle connection failed:", error.message));
  await pool.query("select 1");
}

export async function closeDatabase(): Promise<void> {
  const open = pool;
  pool = null;
  await open?.end();
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params: unknown[] = []): Promise<pg.QueryResult<T>> {
  if (!pool) throw new Error("The database is not connected.");
  return pool.query<T>(text, params);
}

/** For the health check: true when a query answers. */
export async function isDatabaseReady(): Promise<boolean> {
  try {
    await query("select 1");
    return true;
  } catch {
    return false;
  }
}

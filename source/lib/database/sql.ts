export type QueryRow = Record<string, unknown>;
export interface SqlClient {
  query<T extends QueryRow = QueryRow>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
}
export async function transaction<T>(client: SqlClient, work: () => Promise<T>): Promise<T> {
  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '5s'");
    await client.query("SET LOCAL statement_timeout = '10s'");
    const result = await work();
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch { /* Connection is discarded by its owner. */ }
    throw error;
  }
}

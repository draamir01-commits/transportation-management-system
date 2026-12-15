// On Vercel (Turso configured) use the pure-HTTP client, which needs no native binaries.
// Locally, use the full client so a plain SQLite file works.
const { createClient } = process.env.TURSO_DATABASE_URL
  ? await import('@libsql/client/web')
  : await import('@libsql/client');

// Production (Vercel): set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.
// Local development: falls back to a local SQLite file.
const client = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:transport.db',
  authToken: process.env.TURSO_AUTH_TOKEN,
});

function toObjects(rs: any): any[] {
  return rs.rows.map((row: any) => {
    const obj: Record<string, any> = {};
    rs.columns.forEach((col: string, i: number) => {
      const v = row[i];
      obj[col] = typeof v === 'bigint' ? Number(v) : v;
    });
    return obj;
  });
}

export const db = {
  exec: (sql: string) => client.executeMultiple(sql),
  prepare(sql: string) {
    return {
      sql,
      bind: (...args: any[]) => ({ sql, args }),
      run: async (...args: any[]) => {
        const r = await client.execute({ sql, args });
        return {
          changes: r.rowsAffected,
          lastInsertRowid: r.lastInsertRowid != null ? Number(r.lastInsertRowid) : undefined,
        };
      },
      get: async (...args: any[]) => toObjects(await client.execute({ sql, args }))[0],
      all: async (...args: any[]) => toObjects(await client.execute({ sql, args })),
    };
  },
  // Runs several statements atomically
  batch: (stmts: { sql: string; args: any[] }[]) => client.batch(stmts, 'write'),
};

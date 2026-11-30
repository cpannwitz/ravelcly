import { Kysely, PostgresDialect } from 'kysely';
import { Migrator } from 'kysely/migration';
import pg from 'pg';
import type { DB } from './schema.ts';
import * as m0001 from './migrations/0001_initial.ts';

export type { DB } from './schema.ts';
export type Db = Kysely<DB>;

// date columns stay 'YYYY-MM-DD' strings instead of shifting through a JS Date
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

export function createDb(connectionString: string): Db {
  return new Kysely<DB>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString }) }),
  });
}

export async function migrateToLatest(db: Kysely<any>): Promise<void> {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => ({ '0001_initial': m0001 }) },
  });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
}

import { createDb, migrateToLatest } from './index.ts';

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgres://stagepoi:stagepoi@localhost:5432/stagepoi_test';

export default async function setup(): Promise<void> {
  const db = createDb(testDatabaseUrl);
  try {
    await migrateToLatest(db);
  } finally {
    await db.destroy();
  }
}

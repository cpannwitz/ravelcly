import { createDb, migrateToLatest } from './index.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const db = createDb(url);
try {
  await migrateToLatest(db);
  console.log('migrated');
} finally {
  await db.destroy();
}

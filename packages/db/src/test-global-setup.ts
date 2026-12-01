import pg from 'pg';
import { createDb, migrateToLatest } from './index.ts';

// Each Claude worktree (.claude/worktrees/<name>/) gets its own test database, so parallel test runs never truncate each other's tables
const worktree = import.meta.dirname.match(/[/\\]\.claude[/\\]worktrees[/\\]([^/\\]+)/)?.[1];
const testDatabaseName = worktree ? `stagepoi_test_${worktree.toLowerCase().replace(/\W/g, '_')}`.slice(0, 63) : 'stagepoi_test';

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? `postgres://stagepoi:stagepoi@localhost:5432/${testDatabaseName}`;

async function createDatabaseIfMissing(url: string): Promise<void> {
  const target = new URL(url);
  const name = decodeURIComponent(target.pathname.slice(1));
  target.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: target.href });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!rowCount) await admin.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
  } finally {
    await admin.end();
  }
}

export default async function setup(): Promise<void> {
  await createDatabaseIfMissing(testDatabaseUrl);
  const db = createDb(testDatabaseUrl);
  try {
    await migrateToLatest(db);
  } finally {
    await db.destroy();
  }
}

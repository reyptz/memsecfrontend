import "server-only";

import { type Db, MongoClient } from "mongodb";

/**
 * MongoDB access for the dashboard's own data (accounts, sessions, connected
 * repositories, scan history).
 *
 * The audit backend owns `audit_reports` and is never written to from here:
 * every dashboard collection is prefixed with `dashboard_`. Defaults match the
 * backend's (`MONGODB_URI`, `MONGODB_DB`) so both share one database instance.
 */

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://localhost:27017/";
const MONGODB_DB = process.env.MONGODB_DB ?? "devsecops_audit";

export const COLLECTIONS = {
  users: "dashboard_users",
  sessions: "dashboard_sessions",
  repositories: "dashboard_repositories",
  scans: "dashboard_scans",
} as const;

export class DatabaseUnavailableError extends Error {}

type Cache = { client: Promise<MongoClient> | null; indexes: Promise<void> | null };
const globalCache = globalThis as typeof globalThis & { __dashboardMongo?: Cache };
const cache: Cache = (globalCache.__dashboardMongo ??= { client: null, indexes: null });

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection(COLLECTIONS.users).createIndex({ email: 1 }, { unique: true }),
    db.collection(COLLECTIONS.users).createIndex({ id: 1 }, { unique: true }),
    db.collection(COLLECTIONS.sessions).createIndex({ tokenHash: 1 }, { unique: true }),
    // TTL: MongoDB removes a session as soon as `expiresAt` is past.
    db.collection(COLLECTIONS.sessions).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(COLLECTIONS.repositories).createIndex({ id: 1 }, { unique: true }),
    db.collection(COLLECTIONS.repositories).createIndex({ ownerId: 1, url: 1 }, { unique: true }),
    db.collection(COLLECTIONS.scans).createIndex({ id: 1 }, { unique: true }),
    db.collection(COLLECTIONS.scans).createIndex({ repositoryId: 1, createdAt: -1 }),
    db.collection(COLLECTIONS.scans).createIndex({ ownerId: 1, finishedAt: -1 }),
  ]).then(() => undefined);
}

export async function getDb(): Promise<Db> {
  try {
    cache.client ??= new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5_000 }).connect();
    const client = await cache.client;
    const db = client.db(MONGODB_DB);
    cache.indexes ??= ensureIndexes(db);
    await cache.indexes;
    return db;
  } catch (error) {
    // Retry on the next request instead of caching a failed connection.
    cache.client = null;
    cache.indexes = null;
    throw new DatabaseUnavailableError(error instanceof Error ? error.name : "connection_failed");
  }
}

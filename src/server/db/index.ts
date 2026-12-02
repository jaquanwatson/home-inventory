import "server-only";
import { createDb, type Db } from "./connection";

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as { db?: Db };

export const db = globalForDb.db ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;

export * from "./schema";

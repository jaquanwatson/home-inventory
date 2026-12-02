import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { createDb, DATABASE_PATH } from "../src/server/db/connection";

const db = createDb();
migrate(db, { migrationsFolder: "./drizzle" });
console.log(`Migrations applied to ${DATABASE_PATH}`);

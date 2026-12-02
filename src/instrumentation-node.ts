import { createDb, DATABASE_PATH } from "./server/db/connection";
import { setupDatabase } from "./server/db/setup";

try {
  const db = createDb();
  setupDatabase(db);
  db.$client.close();
  console.log(`Database ready: ${DATABASE_PATH}`);
} catch (err) {
  const code = (err as { code?: string }).code;
  if (code === "EACCES" || code === "SQLITE_CANTOPEN" || code === "SQLITE_READONLY") {
    console.error(
      `\nCan't write the database at ${DATABASE_PATH} (${code}).\n` +
        "The app runs as user 1000 inside the container. On the host, run:\n" +
        "  sudo chown -R 1000:1000 ./data\n",
    );
  } else {
    console.error("Database setup failed:", err);
  }
  // Next.js would log this and keep serving a broken app; exit so Docker reports and restarts it.
  process.exit(1);
}

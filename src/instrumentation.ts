// Runs once when the Next.js server starts. Applying migrations here means a new Docker image
// upgrades the database on boot, with no separate migration step.
export async function register() {
  // This exact `if` lets Next drop the import from its edge build, where SQLite can't load.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}

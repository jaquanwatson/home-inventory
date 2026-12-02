import { sql } from "drizzle-orm";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

// Unauthenticated liveness check for Docker: confirms the server is up and the database answers.
export function GET() {
  try {
    db.get(sql`select 1`);
    return new Response("ok", { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response("database unavailable", { status: 503 });
  }
}

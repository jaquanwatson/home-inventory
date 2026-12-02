import { LoginForm } from "./login-form";
import { getAuthConfig } from "@/server/auth/config";
import { safeNextPath } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const config = getAuthConfig();
  const next = safeNextPath((await searchParams).next);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <h1 className="text-2xl font-semibold">Home Inventory</h1>
      {config.mode === "misconfigured" ? (
        <div role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950 dark:text-red-300">
          <p className="font-medium">The server isn&apos;t set up for sign-in yet.</p>
          <p className="mt-1">{config.problem} Set it in the server&apos;s <code>.env</code> file and restart.</p>
        </div>
      ) : (
        <LoginForm next={next} />
      )}
    </main>
  );
}

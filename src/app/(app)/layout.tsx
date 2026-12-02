import Link from "next/link";
import { getAuthConfig } from "@/server/auth/config";
import { logout } from "@/server/auth/actions";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth = getAuthConfig();
  return (
    <>
      {auth.mode === "disabled" && (
        <p className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Development mode: no APP_PASSWORD set, so sign-in is off.
        </p>
      )}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-background/90 backdrop-blur dark:border-slate-800">
        <nav className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:gap-4">
          <Link href="/" className="font-semibold">
            Home Inventory
          </Link>
          <Link href="/items" className="text-sm text-slate-600 hover:underline dark:text-slate-300">
            Items
          </Link>
          <Link href="/locations" className="text-sm text-slate-600 hover:underline dark:text-slate-300">
            Locations
          </Link>
          <Link
            href="/items/new"
            className="ml-auto rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add
          </Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      <footer className="mx-auto flex max-w-3xl items-center gap-4 px-4 pb-8 text-sm text-slate-500">
        <Link href="/export" className="hover:underline">
          Export
        </Link>
        {auth.mode === "enabled" && (
          <form action={logout} className="ml-auto">
            <button className="hover:underline">Log out</button>
          </form>
        )}
      </footer>
    </>
  );
}

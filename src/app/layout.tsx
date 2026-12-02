import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Home Inventory", template: "%s · Home Inventory" },
  description: "Catalog what you own, where it is, and what it's worth.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh font-sans antialiased">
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
      </body>
    </html>
  );
}

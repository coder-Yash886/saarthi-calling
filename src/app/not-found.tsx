import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-background text-foreground">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-8 text-center shadow-lg space-y-4">
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          404
        </p>
        <h1 className="text-2xl font-extrabold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you requested does not exist or has moved.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-[#0F2C59] text-white text-sm font-bold hover:opacity-90"
          >
            Go home
          </Link>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg border border-border text-sm font-bold hover:bg-muted"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}

import Link from "next/link";

export function AuthPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10 sm:px-8">
      <Link
        href="/"
        className="mb-7 text-2xl font-semibold tracking-[-0.025em] text-primary focus-visible:ring-3 focus-visible:ring-ring/15"
      >
        Threadline
      </Link>
      <main className="surface-shadow w-full max-w-[30rem] rounded-2xl bg-card p-6 sm:p-10">
        {children}
      </main>
      <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
        Runtime evidence stays grounded in your project context.
      </p>
    </div>
  );
}

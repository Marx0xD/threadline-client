import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { FullPageStatus } from "@/components/layout/full-page-status";
import { AuthGuard } from "@/features/auth/components/auth-guard";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <FullPageStatus
          title="Preparing your workspace"
          description="Threadline is confirming your secure session."
        />
      }
    >
      <AuthGuard>
        <AppShell>{children}</AppShell>
      </AuthGuard>
    </Suspense>
  );
}

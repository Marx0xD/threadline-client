"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FullPageStatus } from "@/components/layout/full-page-status";
import { useAuth } from "@/providers/auth-provider";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    const query = searchParams.toString();
    const returnTo = `${pathname}${query ? `?${query}` : ""}`;
    router.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  }, [pathname, router, searchParams, status]);

  if (status === "error") {
    return (
      <FullPageStatus
        variant="error"
        title="Authentication is unavailable"
        description="Threadline could not confirm your session. Check the Keycloak configuration and try again."
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (status !== "authenticated") {
    return (
      <FullPageStatus
        title="Preparing your workspace"
        description="Threadline is confirming your secure session."
      />
    );
  }

  return children;
}

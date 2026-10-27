"use client";

import Link from "next/link";
import { ArrowRight, LoaderCircle, LockKeyhole, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuthPanel } from "@/features/auth/components/auth-panel";
import { useAuth } from "@/providers/auth-provider";

export function LoginPanel({ returnTo }: { returnTo?: string }) {
  const { status, login } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.replace("/projects");
  }, [router, status]);

  const handleLogin = async () => {
    setSubmitting(true);
    try {
      await login(returnTo);
    } catch {
      setSubmitting(false);
      toast.error("Sign-in could not start", {
        description: "Check the Keycloak connection and try again.",
      });
    }
  };

  return (
    <AuthPanel>
      <div className="mb-7 flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <LockKeyhole className="size-4 text-primary" /> Secure sign-in
        </span>
        <span className="technical text-[11px] text-muted-foreground">OIDC · PKCE</span>
      </div>
      <h1 className="max-w-sm text-2xl font-semibold leading-8 tracking-[-0.025em] text-balance">
        Debug runtime failures without the noise.
      </h1>
      <p className="mt-2 max-w-[42ch] text-sm leading-6 text-muted-foreground">
        Continue to your protected Threadline workspace through your organization’s identity provider.
      </p>

      {status === "error" ? (
        <div role="alert" className="mt-6 flex gap-3 rounded-xl bg-destructive-soft px-4 py-3 text-sm leading-6 text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Secure sign-in is unavailable</p>
            <p className="mt-0.5">Check the Keycloak connection, then reload this page.</p>
            <button
              type="button"
              className="mt-2 rounded font-semibold underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/20"
              onClick={() => window.location.reload()}
            >
              Retry connection
            </button>
          </div>
        </div>
      ) : null}

      <Button
        className="mt-8 h-11 w-full"
        onClick={handleLogin}
        disabled={submitting || status === "loading" || status === "error"}
      >
        {submitting
          ? "Opening secure sign-in…"
          : status === "loading"
            ? "Checking secure session…"
            : status === "error"
              ? "Sign-in unavailable"
              : "Continue with Keycloak"}
        {status === "loading" || submitting ? (
          <LoaderCircle className="animate-spin" data-icon="inline-end" />
        ) : status !== "error" ? (
          <ArrowRight data-icon="inline-end" />
        ) : null}
      </Button>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        New to Threadline?{" "}
        <Link
          href="/register"
          className="rounded font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/20"
        >
          Create an account
        </Link>
      </div>
    </AuthPanel>
  );
}

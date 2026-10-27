import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPanel } from "@/features/auth/components/login-panel";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#fff8f5]" />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return <LoginPanel returnTo={returnTo} />;
}

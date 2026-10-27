import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivationPanel } from "@/features/auth/components/activation-panel";

export const metadata: Metadata = { title: "Activate your account" };

export default function ActivationPendingPage({
  searchParams,
}: {
  searchParams: Promise<{ username?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#fff8f5]" />}>
      <ActivationContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ActivationContent({
  searchParams,
}: {
  searchParams: Promise<{ username?: string }>;
}) {
  const { username } = await searchParams;
  return <ActivationPanel username={username} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectsWorkspace } from "@/features/projects/components/projects-workspace";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-[38rem] flex-1" />}>
      <ProjectsWorkspace />
    </Suspense>
  );
}

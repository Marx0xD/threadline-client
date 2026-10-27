"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FolderKanban, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateProjectDialog } from "@/features/projects/components/create-project-dialog";
import { ProjectDetails } from "@/features/projects/components/project-details";
import { ProjectList } from "@/features/projects/components/project-list";
import { useProjects } from "@/features/projects/hooks/use-projects";
import type { ProjectCreated } from "@/features/projects/api";
import { projectSelectionQuery } from "@/features/projects/project-url";
import { ApiError } from "@/lib/api/client";
import { pluralize } from "@/lib/format";

export function ProjectsWorkspace() {
  const projects = useProjects();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("selected");
  const [query, setQuery] = useState("");
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const detailsRef = useRef<HTMLDivElement>(null);

  const filteredProjects = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return projects.data ?? [];
    return (projects.data ?? []).filter(
      (project) =>
        project.project_name.toLowerCase().includes(normalized) ||
        project.project_id.toLowerCase().includes(normalized),
    );
  }, [projects.data, query]);

  const selectProject = (projectId: string, scroll = true) => {
    const queryString = projectSelectionQuery(searchParams.toString(), projectId);
    router.push(`${pathname}?${queryString}`, { scroll: false });
    if (scroll && window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => detailsRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
    }
  };

  const handleCreated = (result: ProjectCreated) => {
    setSecrets((current) => ({
      ...current,
      [result.project.project_id]: result.ingestion_key,
    }));
    selectProject(result.project.project_id, false);
  };

  if (projects.error) {
    const forbidden = projects.error instanceof ApiError && projects.error.status === 403;
    return (
      <main className="mx-auto grid w-full max-w-[90rem] flex-1 place-items-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-md text-center">
          <TriangleAlert className="mx-auto size-8 text-destructive" />
          <h1 className="mt-4 text-xl font-semibold">
            {forbidden ? "Project access is restricted" : "Projects could not load"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {forbidden
              ? "The signed-in account is not permitted to access this workspace."
              : "Threadline could not retrieve your owned projects. Check the API connection and try again."}
          </p>
          {!forbidden ? (
            <Button className="mt-5" variant="outline" onClick={() => void projects.refetch()}>
              Try again
            </Button>
          ) : null}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FolderKanban className="size-4 text-primary" />
            {projects.isPending ? "Loading ownership…" : pluralize(projects.data?.length ?? 0, "owned project")}
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Projects
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Select a project to browse reconstructed execution flows and manage ingestion access in one continuous workspace.
          </p>
        </div>
        <CreateProjectDialog onCreated={handleCreated} />
      </div>

      <div className="surface-shadow mt-8 grid min-w-0 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[minmax(18rem,0.75fr)_minmax(0,1.4fr)]">
        <ProjectList
          projects={filteredProjects}
          selectedId={selectedId}
          query={query}
          onQueryChange={setQuery}
          onSelect={selectProject}
          loading={projects.isPending}
        />
        <div ref={detailsRef} className="min-w-0 scroll-mt-24">
          <ProjectDetails
            key={selectedId ?? "no-project"}
            projectId={selectedId}
            secret={selectedId ? secrets[selectedId] : undefined}
            onSecret={(secret) => {
              if (!selectedId) return;
              setSecrets((current) => ({ ...current, [selectedId]: secret }));
            }}
            onDismissSecret={() => {
              if (!selectedId) return;
              setSecrets((current) => {
                const next = { ...current };
                delete next[selectedId];
                return next;
              });
            }}
          />
        </div>
      </div>
    </main>
  );
}

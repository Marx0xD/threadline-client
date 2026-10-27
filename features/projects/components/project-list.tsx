import { FolderKanban, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/features/projects/api";
import { formatDateTime, pluralize } from "@/lib/format";

export function ProjectList({
  projects,
  selectedId,
  query,
  onQueryChange,
  onSelect,
  loading,
}: {
  projects: Project[];
  selectedId: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (projectId: string) => void;
  loading: boolean;
}) {
  return (
    <section className="min-w-0 border-b border-border bg-card lg:border-r lg:border-b-0">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-semibold">Your projects</h2>
          {!loading ? (
            <span className="text-xs text-muted-foreground">
              {pluralize(projects.length, "result")}
            </span>
          ) : null}
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search by name or project ID"
            aria-label="Search projects"
          />
        </div>
      </div>

      <div className="max-h-[62vh] min-h-72 overflow-y-auto lg:max-h-[calc(100dvh-19rem)]">
        {loading ? <ProjectListSkeleton /> : null}
        {!loading && projects.length === 0 ? (
          <div className="grid min-h-72 place-items-center px-6 py-10 text-center">
            <div>
              <FolderKanban className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">
                {query ? "No matching projects" : "No projects yet"}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {query
                  ? "Try another name or public project ID."
                  : "Create one to receive an ingestion credential."}
              </p>
            </div>
          </div>
        ) : null}
        {!loading ? (
          <ul className="divide-y divide-border/70">
            {projects.map((project) => {
              const selected = project.project_id === selectedId;
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelect(project.project_id)}
                    className="group relative w-full px-5 py-4 text-left transition-colors hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 aria-pressed:bg-secondary/75 sm:px-6"
                  >
                    <span
                      className="absolute inset-y-3 left-0 w-0.5 rounded-r-full bg-primary opacity-0 transition-opacity group-aria-pressed:opacity-100"
                      aria-hidden="true"
                    />
                    <span className="block truncate text-sm font-semibold">
                      {project.project_name}
                    </span>
                    <span className="technical mt-1 block truncate text-xs text-muted-foreground">
                      {project.project_id}
                    </span>
                    <span className="mt-2 block text-xs text-muted-foreground">
                      Updated <time dateTime={project.updated_at}>{formatDateTime(project.updated_at)}</time>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function ProjectListSkeleton() {
  return (
    <div className="divide-y divide-border/70" aria-label="Loading projects">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="px-6 py-5">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="mt-3 h-3 w-4/5" />
          <Skeleton className="mt-3 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

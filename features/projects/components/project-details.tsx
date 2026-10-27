"use client";

import { useState } from "react";
import { Clipboard, FolderOpen, KeyRound, LockKeyhole, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlowBrowser } from "@/features/flows/components/flow-browser";
import { OneTimeSecret } from "@/features/projects/components/one-time-secret";
import { RotateKeyDialog } from "@/features/projects/components/rotate-key-dialog";
import { useProject } from "@/features/projects/hooks/use-projects";
import { ApiError } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";

export function ProjectDetails({
  projectId,
  secret,
  onSecret,
  onDismissSecret,
}: {
  projectId: string | null;
  secret?: string;
  onSecret: (secret: string) => void;
  onDismissSecret: () => void;
}) {
  const [tab, setTab] = useState(secret ? "setup" : "overview");
  const project = useProject(projectId);

  if (!projectId) return <NoProjectSelected />;
  if (project.isPending) return <ProjectDetailsSkeleton />;
  if (project.error || !project.data) {
    const inaccessible = project.error instanceof ApiError && [403, 404].includes(project.error.status);
    return (
      <div className="grid min-h-[32rem] place-items-center px-6 py-12 text-center">
        <div className="max-w-sm">
          <TriangleAlert className="mx-auto size-7 text-destructive" />
          <h2 className="mt-4 text-lg font-semibold">
            {inaccessible ? "Project unavailable" : "Project details could not load"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {inaccessible
              ? "This project does not exist or is not owned by the signed-in account. Select another project."
              : "The API did not return this project. Check the connection and try again."}
          </p>
          {!inaccessible ? (
            <Button className="mt-5" variant="outline" onClick={() => void project.refetch()}>
              Try again
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const data = project.data;

  return (
    <section className="min-w-0 bg-card" aria-label={`${data.project_name} details`}>
      <div className="border-b border-border px-5 py-6 sm:px-7 sm:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-2xl font-semibold tracking-[-0.025em]">
                {data.project_name}
              </h2>
              <Badge variant="secondary" className="border border-[#dbeafe] bg-secondary text-secondary-foreground">
                Owned project
              </Badge>
            </div>
            <p className="technical mt-2 break-all text-xs text-muted-foreground">
              {data.project_id}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void copyText(data.project_id, "Project ID")}
          >
            <Clipboard data-icon="inline-start" /> Copy project ID
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="border-b border-border px-5 sm:px-7">
          <TabsList variant="line" aria-label="Project sections">
            <TabsTrigger value="overview" className="px-3 py-3">Overview</TabsTrigger>
            <TabsTrigger value="setup" className="px-3 py-3">Setup &amp; access</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="px-5 py-6 sm:px-7 sm:py-8">
          <FlowBrowser
            key={data.project_id}
            projectId={data.project_id}
            onOpenSetup={() => setTab("setup")}
          />
        </TabsContent>

        <TabsContent value="setup" className="space-y-8 px-5 py-6 sm:px-7 sm:py-8">
          <section aria-labelledby="project-information-heading">
            <h3 id="project-information-heading" className="text-base font-semibold">
              Project information
            </h3>
            <dl className="mt-4 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2">
              <Detail label="Public project ID" value={data.project_id} technical />
              <Detail label="Internal UUID" value={data.id} technical />
              <Detail label="Created" value={formatDateTime(data.created_at)} />
              <Detail label="Last updated" value={formatDateTime(data.updated_at)} />
            </dl>
          </section>

          <section className="border-t border-border pt-8" aria-labelledby="ingestion-heading">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-primary" />
                  <h3 id="ingestion-heading" className="text-base font-semibold">
                    Ingestion access
                  </h3>
                </div>
                <p className="mt-1.5 max-w-[62ch] text-sm leading-6 text-muted-foreground">
                  Runtime clients authenticate with a project-scoped key. Raw keys are never returned by the API after creation or rotation.
                </p>
              </div>
              <RotateKeyDialog
                projectId={data.project_id}
                projectName={data.project_name}
                onRotated={onSecret}
              />
            </div>

            <div className="mt-5">
              {secret ? (
                <OneTimeSecret
                  secret={secret}
                  projectName={data.project_name}
                  onDismiss={onDismissSecret}
                />
              ) : (
                <div className="flex gap-3 rounded-xl bg-muted px-4 py-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-card text-muted-foreground">
                    <LockKeyhole className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Existing secret is concealed</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      For security, Threadline cannot display the active secret. If it was not saved, rotate the key to issue a replacement.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </section>
  );
}

function Detail({ label, value, technical = false }: { label: string; value: string; technical?: boolean }) {
  return (
    <div className="min-w-0 border-b border-border px-4 py-4 last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={`mt-1.5 break-all text-sm ${technical ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

function NoProjectSelected() {
  return (
    <div className="grid min-h-[32rem] place-items-center px-6 py-12 text-center">
      <div className="max-w-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
          <FolderOpen className="size-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold">Select a project</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Choose a project from the list to inspect its identifiers and manage ingestion access without leaving this workspace.
        </p>
      </div>
    </div>
  );
}

function ProjectDetailsSkeleton() {
  return (
    <div className="min-h-[32rem] px-7 py-7" aria-label="Loading project details">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="mt-3 h-3 w-44" />
      <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="bg-card p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-4 w-4/5" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-10 h-5 w-40" />
      <Skeleton className="mt-4 h-28 w-full" />
    </div>
  );
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  } catch {
    toast.error("Copy failed", { description: "Select the value and copy it manually." });
  }
}

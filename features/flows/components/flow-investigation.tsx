"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CircleAlert,
  Clipboard,
  Clock3,
  Layers3,
  RotateCcw,
  Server,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { FlowCase } from "@/features/flows/api";
import { DeepInvestigation } from "@/features/flows/components/deep-investigation";
import { OperationWorkspace } from "@/features/flows/components/operation-workspace";
import { formatDuration, getFlowTimestamp, isFailedFlow } from "@/features/flows/flow-list";
import { useProjectFlow } from "@/features/flows/hooks/use-flows";
import {
  flattenOperations,
  getInvestigationLoadError,
  matchesFlowIdentity,
  normalizeErrors,
  normalizeOperations,
  type InvestigationError,
  type InvestigationLoadError,
} from "@/features/flows/investigation-model";
import { formatDateTime, pluralize } from "@/lib/format";

export function FlowInvestigation({
  projectId,
  flowId,
}: {
  projectId: string;
  flowId: string;
}) {
  const [selectedOperationKey, setSelectedOperationKey] = useState<string | null>(null);
  const flow = useProjectFlow(projectId, flowId);
  const projectHref = `/projects?selected=${encodeURIComponent(projectId)}`;

  if (flow.isPending) return <FlowInvestigationSkeleton />;
  if (flow.error) {
    return (
      <InvestigationErrorState
        projectHref={projectHref}
        state={getInvestigationLoadError(flow.error)}
        onRetry={() => void flow.refetch()}
      />
    );
  }
  if (!flow.data || !matchesFlowIdentity(flow.data, projectId, flowId)) {
    return (
      <InvestigationErrorState
        projectHref={projectHref}
        state={{
          title: "Flow identity mismatch",
          description:
            "The backend response did not match the project and flow identifiers in this URL. Return to the project and select the flow again.",
          retryable: false,
        }}
      />
    );
  }

  const operations = normalizeOperations(flow.data.case_file.operations);
  const errors = normalizeErrors(flow.data.case_file.errors);

  return (
    <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      <InvestigationNavigation
        projectId={projectId}
        flowId={flowId}
        projectHref={projectHref}
      />
      <FlowSummary flow={flow.data} errors={errors} operationCount={flattenOperations(operations).length} />

      <div className="mt-6">
        <OperationWorkspace
          operations={operations}
          selectedKey={selectedOperationKey}
          onSelectedKeyChange={setSelectedOperationKey}
        />
      </div>

      <DeepInvestigation
        projectId={projectId}
        flowId={flowId}
        flow={flow.data}
        onSelectOperation={setSelectedOperationKey}
      />

      <ReconstructionMetadata flow={flow.data} />
    </main>
  );
}

function InvestigationNavigation({
  projectId,
  flowId,
  projectHref,
}: {
  projectId: string;
  flowId: string;
  projectHref: string;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link className="underline-offset-4 hover:text-primary hover:underline" href="/projects">
          Projects
        </Link>
        <span aria-hidden="true">/</span>
        <Link className="max-w-56 truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline" href={projectHref}>
          {projectId}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-64 truncate font-mono text-xs">{flowId}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        <Button render={<Link href={projectHref} />} variant="outline" size="sm">
          <ArrowLeft data-icon="inline-start" /> Project flows
        </Button>
        <Button variant="outline" size="sm" onClick={() => void copyText(flowId, "Flow ID")}>
          <Clipboard data-icon="inline-start" /> Copy flow ID
        </Button>
      </div>
    </div>
  );
}

function FlowSummary({
  flow,
  errors,
  operationCount,
}: {
  flow: FlowCase;
  errors: InvestigationError[];
  operationCount: number;
}) {
  const failed = isFailedFlow(flow);
  const timestamp = getFlowTimestamp(flow);

  return (
    <section className="surface-shadow mt-5 overflow-hidden rounded-2xl border border-border bg-card" aria-labelledby="flow-summary-heading">
      <div className="grid min-w-0 gap-6 px-5 py-6 sm:px-7 sm:py-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge variant="outline" className="bg-muted font-semibold">
              {flow.http_method ?? "Method unavailable"}
            </Badge>
            <HttpStatusBadge status={flow.http_status_code} failed={failed} />
            <TerminalStateBadge state={flow.terminal_state} />
          </div>
          <h1 id="flow-summary-heading" className="mt-4 break-words text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            {flow.http_route ?? "Execution flow"}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-4 text-primary" />
              <span className="font-mono font-medium text-foreground">{formatDuration(flow.duration_ms)}</span>
            </span>
            <time dateTime={timestamp}>{formatDateTime(timestamp)}</time>
            {flow.service_name ? (
              <span className="inline-flex items-center gap-1.5">
                <Server className="size-4" /> {flow.service_name}
              </span>
            ) : null}
            {flow.environment ? <span>{flow.environment}</span> : null}
          </div>
          <div className="mt-4 flex min-w-0 flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="min-w-0">
              Flow <code className="break-all font-mono text-foreground">{flow.flow_id}</code>
            </span>
            <span className="min-w-0">
              Case <code className="break-all font-mono text-foreground">{flow.id}</code>
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-3 overflow-hidden rounded-xl bg-muted/70 lg:min-w-[22rem]">
          <SummaryFact label="State" value={flow.terminal_state} error={failed} />
          <SummaryFact label="Operations" value={String(operationCount)} />
          <SummaryFact label="Evidence" value={String(flow.evidence_event_count)} />
        </dl>
      </div>

      {errors.length > 0 ? <FlowErrors errors={errors} /> : null}
    </section>
  );
}

function FlowErrors({ errors }: { errors: InvestigationError[] }) {
  const first = errors[0];
  return (
    <div className="border-t border-destructive/15 bg-destructive-soft/65 px-5 py-5 sm:px-7">
      <div className="flex items-start gap-3">
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold text-destructive">
              {first.errorType ?? "Runtime error recorded"}
            </h2>
            <Badge variant="destructive">{pluralize(errors.length, "error")}</Badge>
          </div>
          <p className="mt-1 break-words text-sm leading-6 text-foreground">
            {first.errorMessage ?? "The reconstruction marks this event as erroneous but contains no error message."}
          </p>
          <ErrorContext error={first} />

          <details className="mt-3">
            <summary className="w-fit cursor-pointer text-sm font-semibold text-destructive underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/15">
              View all reconstructed error records
            </summary>
            <ol className="mt-3 space-y-2">
              {errors.map((error, index) => (
                <li key={`${error.eventId ?? "error"}-${index}`} className="rounded-xl bg-card/80 px-4 py-3">
                  <p className="text-sm font-semibold">{error.errorType ?? "Error type unavailable"}</p>
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {error.errorMessage ?? "Error message unavailable"}
                  </p>
                  <ErrorContext error={error} />
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>
    </div>
  );
}

function ErrorContext({ error }: { error: InvestigationError }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
      {error.operationId ? <span>operation: {error.operationId}</span> : null}
      {error.eventId ? <span>event: {error.eventId}</span> : null}
      {error.eventKind ? <span>{error.eventKind}</span> : null}
      {error.eventFamily || error.eventPhase ? (
        <span>{[error.eventFamily, error.eventPhase].filter(Boolean).join(" / ")}</span>
      ) : null}
      {error.timestamp ? <time dateTime={error.timestamp}>{formatDateTime(error.timestamp)}</time> : null}
    </div>
  );
}

function ReconstructionMetadata({ flow }: { flow: FlowCase }) {
  return (
    <details className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
      <summary className="flex cursor-pointer items-center gap-2 px-5 py-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 sm:px-6">
        <Layers3 className="size-4 text-primary" /> Reconstruction metadata
      </summary>
      <dl className="grid border-t border-border sm:grid-cols-2 lg:grid-cols-4">
        <MetadataFact label="Reconstruction version" value={String(flow.reconstruction_version)} />
        <MetadataFact label="Evidence events" value={String(flow.evidence_event_count)} />
        <MetadataFact label="Database queries" value={flow.db_query_count === null ? null : String(flow.db_query_count)} />
        <MetadataFact label="Database duration" value={flow.db_duration_ms === null ? null : formatDuration(flow.db_duration_ms)} />
        <MetadataFact label="Source version key" value={flow.source_version_key ?? null} technical />
        <MetadataFact label="Evidence hash" value={flow.evidence_hash} technical />
        <MetadataFact label="Case created" value={formatDateTime(flow.created_at)} />
        <MetadataFact label="Case updated" value={formatDateTime(flow.updated_at)} />
      </dl>
    </details>
  );
}

function SummaryFact({ label, value, error = false }: { label: string; value: string; error?: boolean }) {
  return (
    <div className="min-w-0 border-r border-border px-3 py-3 text-center last:border-r-0">
      <dt className="text-[0.65rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</dt>
      <dd className={`mt-1 truncate font-mono text-xs font-semibold capitalize ${error ? "text-destructive" : "text-foreground"}`}>
        {value}
      </dd>
    </div>
  );
}

function MetadataFact({ label, value, technical = false }: { label: string; value: string | null; technical?: boolean }) {
  return (
    <div className="min-w-0 border-b border-border px-5 py-4 last:border-b-0 sm:border-r sm:[&:nth-child(even)]:border-r-0 lg:[&:nth-child(even)]:border-r lg:[&:nth-child(4n)]:border-r-0 lg:[&:nth-last-child(-n+4)]:border-b-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={`mt-1.5 break-all text-sm ${technical ? "font-mono text-xs" : ""}`}>
        {value ?? "Unavailable"}
      </dd>
    </div>
  );
}

function HttpStatusBadge({ status, failed }: { status: number | null; failed: boolean }) {
  if (status === null) return <Badge variant="outline">HTTP status unavailable</Badge>;
  const statusClass =
    status >= 400 || failed
      ? "border-destructive/20 bg-destructive-soft text-destructive"
      : status >= 300
        ? "border-warning/20 bg-warning-soft text-warning"
        : "border-success/15 bg-success-soft text-success";
  return <Badge variant="outline" className={statusClass}>HTTP {status}</Badge>;
}

function TerminalStateBadge({ state }: { state: FlowCase["terminal_state"] }) {
  const stateClass =
    state === "failed"
      ? "border-destructive/20 bg-destructive-soft text-destructive"
      : state === "incomplete" || state === "unknown"
        ? "border-warning/20 bg-warning-soft text-warning"
        : "border-success/15 bg-success-soft text-success";
  return <Badge variant="outline" className={`capitalize ${stateClass}`}>{state}</Badge>;
}

function InvestigationErrorState({
  projectHref,
  state,
  onRetry,
}: {
  projectHref: string;
  state: InvestigationLoadError;
  onRetry?: () => void;
}) {
  return (
    <main className="mx-auto grid w-full max-w-[90rem] flex-1 place-items-center px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-md text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-destructive-soft text-destructive">
          <TriangleAlert className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold">{state.title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{state.description}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button render={<Link href={projectHref} />} variant="outline">
            <ArrowLeft data-icon="inline-start" /> Back to project flows
          </Button>
          {state.retryable && onRetry ? (
            <Button onClick={onRetry}>
              <RotateCcw data-icon="inline-start" /> Try again
            </Button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export function FlowInvestigationSkeleton() {
  return (
    <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-8 sm:px-6 lg:px-8" aria-label="Loading flow investigation">
      <Skeleton className="h-4 w-72" />
      <div className="surface-shadow mt-5 rounded-2xl border border-border bg-card p-6 sm:p-7">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
        <Skeleton className="mt-5 h-8 w-2/3 max-w-md" />
        <Skeleton className="mt-4 h-4 w-4/5 max-w-xl" />
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <div className="rounded-2xl border border-border bg-card p-5">
          <Skeleton className="h-6 w-44" />
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="mt-3 h-16 w-full" />)}
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-5 h-44 w-full" />
        </div>
      </div>
    </main>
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

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Braces,
  CircleAlert,
  Clock3,
  Search,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { FlowCase } from "@/features/flows/api";
import {
  filterAndSortFlows,
  flowInvestigationHref,
  formatDuration,
  getFlowTimestamp,
  isFailedFlow,
  type FlowFilter,
  type FlowSort,
} from "@/features/flows/flow-list";
import { useProjectFlows } from "@/features/flows/hooks/use-flows";
import { ApiError } from "@/lib/api/client";
import { formatDateTime, pluralize } from "@/lib/format";

const PAGE_SIZE = 25;

const sortLabels: Record<FlowSort, string> = {
  newest: "Newest case first",
  longest: "Longest first",
  shortest: "Shortest first",
};

export function FlowBrowser({
  projectId,
  onOpenSetup,
}: {
  projectId: string;
  onOpenSetup: () => void;
}) {
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FlowFilter>("all");
  const [sort, setSort] = useState<FlowSort>("newest");
  const flows = useProjectFlows(projectId, {
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });
  const visibleFlows = useMemo(
    () => filterAndSortFlows(flows.data ?? [], query, filter, sort),
    [filter, flows.data, query, sort],
  );
  const failedCount = (flows.data ?? []).filter(isFailedFlow).length;

  return (
    <section aria-labelledby="flow-browser-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 id="flow-browser-heading" className="text-lg font-semibold tracking-[-0.015em]">
            Recent execution flows
          </h3>
          <p className="mt-1 max-w-[68ch] text-sm leading-6 text-muted-foreground">
            Reconstructed requests for this project, newest case first. Open a flow to continue into its investigation workspace.
          </p>
        </div>
        {!flows.isPending && flows.data ? (
          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
            <span>{pluralize(flows.data.length, "flow")} loaded</span>
            {failedCount > 0 ? (
              <Badge className="border border-destructive/15 bg-destructive-soft text-destructive">
                {pluralize(failedCount, "failure")}
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-5 rounded-xl bg-muted/60 p-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="bg-card pl-9"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search route, flow ID, service, status…"
              aria-label="Search flows on this page"
            />
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <FlowFilterButton active={filter === "all"} onClick={() => setFilter("all")}>
              All
            </FlowFilterButton>
            <FlowFilterButton active={filter === "failed"} onClick={() => setFilter("failed")}>
              Failed
            </FlowFilterButton>
            <FlowFilterButton active={filter === "completed"} onClick={() => setFilter("completed")}>
              Completed
            </FlowFilterButton>
            <FlowFilterButton active={filter === "incomplete"} onClick={() => setFilter("incomplete")}>
              Incomplete
            </FlowFilterButton>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" size="sm" className="ml-auto bg-card" />}
              >
                <ArrowUpDown data-icon="inline-start" />
                {sortLabels[sort]}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl border border-border">
                <DropdownMenuLabel>Sort this page</DropdownMenuLabel>
                {(Object.keys(sortLabels) as FlowSort[]).map((option) => (
                  <DropdownMenuItem key={option} onClick={() => setSort(option)}>
                    <span className={option === sort ? "font-semibold text-primary" : ""}>
                      {sortLabels[option]}
                    </span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          Search, status filters, and duration sorting apply only to the {flows.data?.length ?? 0} flows loaded on this page.
        </p>
      </div>

      <div className="mt-4" aria-live="polite">
        {flows.isPending ? <FlowListSkeleton /> : null}
        {flows.error ? <FlowListError error={flows.error} onRetry={() => void flows.refetch()} /> : null}
        {!flows.isPending && !flows.error && flows.data?.length === 0 ? (
          page === 0 ? (
            <NoFlows onOpenSetup={onOpenSetup} />
          ) : (
            <NoPageResults onPrevious={() => setPage((current) => Math.max(0, current - 1))} />
          )
        ) : null}
        {!flows.isPending && !flows.error && flows.data && flows.data.length > 0 ? (
          visibleFlows.length > 0 ? (
            <ul className="space-y-2.5">
              {visibleFlows.map((flow) => (
                <FlowRow key={flow.id} flow={flow} projectId={projectId} />
              ))}
            </ul>
          ) : (
            <NoMatchingFlows onClear={() => { setQuery(""); setFilter("all"); }} />
          )
        ) : null}
      </div>

      {!flows.error && flows.data && (page > 0 || flows.data.length === PAGE_SIZE) ? (
        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} · up to {PAGE_SIZE} reconstructed flows per page
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0 || flows.isFetching}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
            >
              <ArrowLeft data-icon="inline-start" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={flows.data.length < PAGE_SIZE || flows.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              Next <ArrowRight data-icon="inline-end" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function FlowFilterButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      aria-pressed={active}
      className={active ? "border border-primary/10" : "text-muted-foreground"}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function FlowRow({ flow, projectId }: { flow: FlowCase; projectId: string }) {
  const failed = isFailedFlow(flow);
  const timestamp = getFlowTimestamp(flow);

  return (
    <li>
      <Link
        href={flowInvestigationHref(projectId, flow.flow_id)}
        className={`group grid min-w-0 gap-4 rounded-xl border p-4 transition-[background-color,border-color,box-shadow] focus-visible:ring-3 focus-visible:ring-ring/15 focus-visible:outline-none sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center ${
          failed
            ? "border-destructive/15 bg-destructive-soft/55 hover:border-destructive/25 hover:bg-destructive-soft/80"
            : "border-border bg-card hover:border-primary/20 hover:bg-secondary/25"
        }`}
      >
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="technical rounded-md bg-muted px-2 py-1 text-xs font-semibold text-foreground">
              {flow.http_method ?? "—"}
            </span>
            <span className="min-w-0 truncate font-mono text-sm font-medium">
              {flow.http_route ?? "Route unavailable"}
            </span>
            <HttpStatusBadge status={flow.http_status_code} failed={failed} />
            <ExecutionStateBadge state={flow.terminal_state} />
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="technical truncate">{flow.flow_id}</span>
            {flow.service_name ? <span>{flow.service_name}</span> : null}
            {flow.environment ? <span>{flow.environment}</span> : null}
            {failed ? (
              <span className="inline-flex items-center gap-1 font-medium text-destructive">
                <CircleAlert className="size-3.5" />
                {flow.error_count > 0 ? pluralize(flow.error_count, "error") : "Error recorded"}
              </span>
            ) : null}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_1.4fr_auto] items-center gap-4 border-t border-border/70 pt-3 lg:border-t-0 lg:pt-0">
          <FlowMetric label="Duration" value={formatDuration(flow.duration_ms)} technical />
          <FlowMetric label="Started" value={formatDateTime(timestamp)} />
          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </div>
      </Link>
    </li>
  );
}

function HttpStatusBadge({ status, failed }: { status: number | null; failed: boolean }) {
  if (status === null) {
    return <Badge variant="outline" className="font-mono font-normal text-muted-foreground">Status unavailable</Badge>;
  }
  const statusClass =
    status >= 400
      ? "border-destructive/20 bg-destructive-soft text-destructive"
      : status >= 300
        ? "border-warning/20 bg-warning-soft text-warning"
        : failed
          ? "border-destructive/20 bg-destructive-soft text-destructive"
          : "border-success/15 bg-success-soft text-success";
  return (
    <Badge
      variant="outline"
      className={`font-mono font-medium ${statusClass}`}
    >
      {status}
    </Badge>
  );
}

function ExecutionStateBadge({ state }: { state: FlowCase["terminal_state"] }) {
  const label = state.charAt(0).toUpperCase() + state.slice(1);
  return (
    <Badge variant="secondary" className="border border-primary/10 capitalize">
      {label}
    </Badge>
  );
}

function FlowMetric({ label, value, technical = false }: { label: string; value: string; technical?: boolean }) {
  return (
    <span className="min-w-0">
      <span className="block text-[0.68rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
      <span className={`mt-0.5 block truncate text-xs text-foreground ${technical ? "font-mono tabular-nums" : ""}`}>
        {value}
      </span>
    </span>
  );
}

function FlowListSkeleton() {
  return (
    <div className="space-y-2.5" aria-label="Loading execution flows">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="rounded-xl border border-border bg-card p-5">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-14" />
            <Skeleton className="h-6 w-52" />
            <Skeleton className="h-6 w-16" />
          </div>
          <Skeleton className="mt-3 h-3 w-3/5" />
        </div>
      ))}
    </div>
  );
}

function FlowListError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const inaccessible = error instanceof ApiError && [403, 404].includes(error.status);
  const unauthenticated = error instanceof ApiError && error.status === 401;
  return (
    <div className="rounded-xl border border-destructive/15 bg-destructive-soft px-5 py-8 text-center">
      <TriangleAlert className="mx-auto size-6 text-destructive" />
      <h4 className="mt-3 font-semibold">
        {unauthenticated
          ? "Your session has expired"
          : inaccessible
            ? "Flows are unavailable"
            : "Execution flows could not load"}
      </h4>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">
        {unauthenticated
          ? "Sign in again to continue browsing project flows."
          : inaccessible
            ? "This project was not found or is not owned by the signed-in account."
            : "Threadline could not retrieve reconstructed flows. Check the API connection and try again."}
      </p>
      {!unauthenticated && !inaccessible ? (
        <Button className="mt-4" size="sm" variant="outline" onClick={onRetry}>Try again</Button>
      ) : null}
    </div>
  );
}

function NoFlows({ onOpenSetup }: { onOpenSetup: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/35 px-5 py-10 text-center">
      <Braces className="mx-auto size-7 text-primary" />
      <h4 className="mt-3 font-semibold">No reconstructed flows yet</h4>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">
        Send runtime evidence with this project&apos;s ingestion key. Reconstructed requests will appear here once evidence has been processed.
      </p>
      <Button className="mt-4" size="sm" variant="outline" onClick={onOpenSetup}>
        Review ingestion setup
      </Button>
    </div>
  );
}

function NoMatchingFlows({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-xl bg-muted/45 px-5 py-9 text-center">
      <Search className="mx-auto size-6 text-muted-foreground" />
      <h4 className="mt-3 font-semibold">No matching flows on this page</h4>
      <p className="mt-1 text-sm text-muted-foreground">Try another route, identifier, state, or status.</p>
      <Button className="mt-4" size="sm" variant="outline" onClick={onClear}>Clear filters</Button>
    </div>
  );
}

function NoPageResults({ onPrevious }: { onPrevious: () => void }) {
  return (
    <div className="rounded-xl bg-muted/45 px-5 py-9 text-center">
      <Clock3 className="mx-auto size-6 text-muted-foreground" />
      <h4 className="mt-3 font-semibold">No older flows on this page</h4>
      <p className="mt-1 text-sm text-muted-foreground">Return to the previous page to continue browsing.</p>
      <Button className="mt-4" size="sm" variant="outline" onClick={onPrevious}>
        <ArrowLeft data-icon="inline-start" /> Previous page
      </Button>
    </div>
  );
}

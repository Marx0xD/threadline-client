import type { FlowCase } from "@/features/flows/api";

export type FlowFilter = "all" | "failed" | "completed" | "incomplete";
export type FlowSort = "newest" | "longest" | "shortest";

export function isFailedFlow(flow: FlowCase) {
  return flow.has_error || flow.terminal_state === "failed";
}

export function getFlowTimestamp(flow: FlowCase) {
  return flow.started_at ?? flow.created_at;
}

export function formatDuration(durationMs: number | null) {
  if (durationMs === null) return "Unavailable";
  if (durationMs < 1_000) return `${durationMs} ms`;
  return `${(durationMs / 1_000).toFixed(durationMs < 10_000 ? 2 : 1)} s`;
}

export function filterAndSortFlows(
  flows: FlowCase[],
  query: string,
  filter: FlowFilter,
  sort: FlowSort,
) {
  const normalized = query.trim().toLowerCase();
  const filtered = flows.filter((flow) => {
    const matchesFilter =
      filter === "all" ||
      (filter === "failed" && isFailedFlow(flow)) ||
      (filter === "completed" && flow.terminal_state === "completed") ||
      (filter === "incomplete" &&
        ["incomplete", "unknown"].includes(flow.terminal_state));

    if (!matchesFilter) return false;
    if (!normalized) return true;

    return [
      flow.flow_id,
      flow.http_method,
      flow.http_route,
      flow.http_status_code,
      flow.terminal_state,
      flow.service_name,
      flow.environment,
    ]
      .filter((value) => value !== null)
      .some((value) => String(value).toLowerCase().includes(normalized));
  });

  if (sort === "newest") return filtered;

  return filtered.toSorted((left, right) => {
    const leftDuration = left.duration_ms ?? (sort === "longest" ? -1 : Infinity);
    const rightDuration = right.duration_ms ?? (sort === "longest" ? -1 : Infinity);
    return sort === "longest"
      ? rightDuration - leftDuration
      : leftDuration - rightDuration;
  });
}

export function flowInvestigationHref(projectId: string, flowId: string) {
  return `/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}`;
}

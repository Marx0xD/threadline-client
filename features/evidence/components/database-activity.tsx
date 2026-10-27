"use client";

import { AlertCircle, Database, Fingerprint, MousePointerClick } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RuntimeEvidenceItem } from "@/features/evidence/api";
import {
  findEvidenceEvent,
  getQueryFingerprintIds,
  hasDatabaseTelemetry,
  type DatabaseSummary,
} from "@/features/evidence/evidence-model";
import { formatDuration } from "@/features/flows/flow-list";
import { getInvestigationSectionError } from "@/features/flows/investigation-section-error";
import { formatDateTime, pluralize } from "@/lib/format";

export function DatabaseActivity({
  summary,
  events,
  isPending,
  error,
  selectedEventId,
  onInspectEvent,
  onRetry,
}: {
  summary: DatabaseSummary;
  events: RuntimeEvidenceItem[] | undefined;
  isPending: boolean;
  error: unknown;
  selectedEventId: string | null;
  onInspectEvent: (eventId: string) => void;
  onRetry: () => void;
}) {
  const databaseEvents = (events ?? []).filter(hasDatabaseTelemetry);
  const selected = findEvidenceEvent(databaseEvents, selectedEventId);

  if (isPending) return <div className="p-5 sm:p-6"><Skeleton className="h-6 w-48" /><Skeleton className="mt-5 h-28 w-full" /><Skeleton className="mt-4 h-52 w-full" /></div>;
  if (error) {
    const state = getInvestigationSectionError(error, "database telemetry");
    return <DatabaseMessage icon={AlertCircle} title={state.title} description={state.description} action={state.retryable ? <Button variant="outline" onClick={onRetry}>Try again</Button> : undefined} />;
  }
  if (!summary.telemetryPresent && databaseEvents.length === 0) return <DatabaseMessage icon={Database} title="No database telemetry" description="No database summary or database-instrumented runtime event was collected for this flow." />;

  return (
    <div className="min-w-0">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Database className="size-5 text-primary" /><h3 className="font-semibold">Database activity</h3></div><Badge variant="secondary">{pluralize(databaseEvents.length, "telemetry event")}</Badge></div>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">Collected telemetry is evidence, not a diagnosis. Any N+1 or slow-query conclusion remains in the deterministic findings tab.</p>
        <dl className="mt-5 grid overflow-hidden rounded-xl bg-muted/65 sm:grid-cols-3 lg:grid-cols-6">
          <Metric label="Queries" value={summary.queryCount} />
          <Metric label="Failed" value={summary.failedQueryCount} error={(summary.failedQueryCount ?? 0) > 0} />
          <Metric label="DB time" value={summary.totalDurationMs === null ? null : formatDuration(summary.totalDurationMs)} />
          <Metric label="Slow" value={summary.slowQueryCount} />
          <Metric label="Unique" value={summary.uniqueFingerprintCount} />
          <Metric label="Repeated" value={summary.repeatedFingerprintCount} />
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">{[summary.dbSystem, summary.dbDriver].filter(Boolean).join(" · ") || "Database system and driver unavailable"}</p>
      </div>
      <div className="grid min-w-0 lg:grid-cols-[minmax(0,0.85fr)_minmax(22rem,1.15fr)]">
        <ol className="divide-y divide-border border-b border-border lg:border-r lg:border-b-0">
          {databaseEvents.length > 0 ? databaseEvents.map((event) => {
            const active = selected?.id === event.id;
            return <li key={event.id}><button type="button" aria-pressed={active} onClick={() => onInspectEvent(event.event_id)} className={`w-full px-5 py-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 sm:px-6 ${active ? "bg-secondary" : "hover:bg-muted/60"}`}><div className="flex flex-wrap items-center gap-2"><span className="font-mono text-sm font-semibold">{event.event_kind}</span>{event.has_error ? <Badge variant="destructive">Failed</Badge> : null}</div><p className="mt-1 text-xs text-muted-foreground">{[event.db_system, event.operation_id, formatDateTime(event.event_timestamp)].filter(Boolean).join(" · ")}</p></button></li>;
          }) : <li className="px-5 py-8 text-center text-sm text-muted-foreground sm:px-6">The reconstructed summary exists, but no database-instrumented event is present in the runtime response.</li>}
        </ol>
        <DatabaseInspector event={selected} sourceEventId={summary.sourceEventId} onInspectEvent={onInspectEvent} />
      </div>
    </div>
  );
}

function DatabaseInspector({ event, sourceEventId, onInspectEvent }: { event: RuntimeEvidenceItem | null; sourceEventId: string | null; onInspectEvent: (eventId: string) => void }) {
  if (!event) return <aside className="grid min-h-64 place-items-center px-6 py-10 text-center"><div className="max-w-sm"><MousePointerClick className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 font-semibold">Select database evidence</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Inspect collected counts and query fingerprint identifiers. Full SQL is not part of this contract.</p>{sourceEventId ? <Button variant="outline" size="sm" className="mt-4" onClick={() => onInspectEvent(sourceEventId)}>Open summary event</Button> : null}</div></aside>;
  const fingerprints = getQueryFingerprintIds(event);
  return <aside className="min-w-0 px-5 py-5 sm:px-6"><h4 className="font-semibold">Telemetry event</h4><p className="mt-2 break-all font-mono text-sm">{event.event_id}</p><dl className="mt-5 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2"><DbFact label="Query count" value={event.db_query_count} /><DbFact label="Failed queries" value={event.db_failed_query_count} /><DbFact label="Total DB time" value={event.db_total_duration_ms === null || event.db_total_duration_ms === undefined ? null : formatDuration(event.db_total_duration_ms)} /><DbFact label="Slow queries" value={event.db_slow_query_count} /><DbFact label="Unique fingerprints" value={event.db_unique_fingerprint_count} /><DbFact label="Repeated fingerprints" value={event.db_repeated_fingerprint_count} /><DbFact label="Operation" value={event.operation_id ?? null} technical /><DbFact label="System / driver" value={[event.db_system, event.db_driver].filter(Boolean).join(" / ") || null} /></dl><section className="mt-6"><div className="flex items-center gap-2"><Fingerprint className="size-4 text-primary" /><h5 className="text-sm font-semibold">Query fingerprints</h5></div>{fingerprints.length > 0 ? <ul className="mt-2 flex flex-wrap gap-2">{fingerprints.map((fingerprint) => <li key={fingerprint} className="max-w-full break-all rounded-lg bg-muted px-2.5 py-1.5 font-mono text-xs">{fingerprint}</li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">No fingerprint identifiers were returned for this event.</p>}</section><Button variant="outline" size="sm" className="mt-6" onClick={() => onInspectEvent(event.event_id)}>Inspect full runtime event</Button></aside>;
}

function Metric({ label, value, error = false }: { label: string; value: string | number | null; error?: boolean }) { return <div className="min-w-0 border-b border-border px-3 py-3 text-center last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0"><dt className="text-[0.68rem] uppercase tracking-[0.08em] text-muted-foreground">{label}</dt><dd className={`mt-1 font-mono text-sm font-semibold ${error ? "text-destructive" : ""}`}>{value ?? "—"}</dd></div>; }
function DbFact({ label, value, technical = false }: { label: string; value: string | number | null | undefined; technical?: boolean }) { return <div className="min-w-0 border-b border-border px-3 py-3 sm:border-r"><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`mt-1 break-all text-xs ${technical ? "font-mono" : ""}`}>{value ?? "Unavailable"}</dd></div>; }
function DatabaseMessage({ icon: Icon, title, description, action }: { icon: typeof AlertCircle; title: string; description: string; action?: React.ReactNode }) { return <div className="grid min-h-72 place-items-center px-6 py-10 text-center"><div className="max-w-lg"><Icon className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>{action ? <div className="mt-5 flex justify-center">{action}</div> : null}</div></div>; }

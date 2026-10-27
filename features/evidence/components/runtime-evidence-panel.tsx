"use client";

import { useMemo } from "react";
import {
  AlertCircle,
  Braces,
  CircleAlert,
  Clock3,
  ListTree,
  MousePointerClick,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { RuntimeEvidenceItem } from "@/features/evidence/api";
import {
  findEvidenceEvent,
  redactSensitiveData,
  resolveEvidencePath,
} from "@/features/evidence/evidence-model";
import { formatDuration } from "@/features/flows/flow-list";
import { getInvestigationSectionError } from "@/features/flows/investigation-section-error";
import { formatDateTime, pluralize } from "@/lib/format";

export function RuntimeEvidencePanel({
  events,
  isPending,
  error,
  selectedEventId,
  selectedPath,
  onSelectEvent,
  onSelectOperation,
  onRetry,
}: {
  events: RuntimeEvidenceItem[] | undefined;
  isPending: boolean;
  error: unknown;
  selectedEventId: string | null;
  selectedPath: string | null;
  onSelectEvent: (eventId: string) => void;
  onSelectOperation: (operationId: string) => void;
  onRetry: () => void;
}) {
  const ordered = useMemo(
    () => [...(events ?? [])].sort((left, right) => Date.parse(left.event_timestamp) - Date.parse(right.event_timestamp)),
    [events],
  );
  const selected = findEvidenceEvent(ordered, selectedEventId);

  if (isPending) return <EvidenceSkeleton />;
  if (error) {
    const state = getInvestigationSectionError(error, "runtime evidence");
    return <EvidenceMessage icon={AlertCircle} title={state.title} description={state.description} action={state.retryable ? <Button variant="outline" onClick={onRetry}>Try again</Button> : undefined} />;
  }
  if (ordered.length === 0) {
    return <EvidenceMessage icon={ListTree} title="Evidence was not collected" description="The backend returned no runtime events for this flow. This is different from a successful diagnostic result: there is no event evidence to inspect." />;
  }

  return (
    <div className="grid min-w-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(22rem,1.1fr)]">
      <section className="min-w-0 border-b border-border lg:border-r lg:border-b-0" aria-labelledby="runtime-events-heading">
        <div className="border-b border-border px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="runtime-events-heading" className="font-semibold">Runtime events</h3>
            <Badge variant="secondary">{pluralize(ordered.length, "event")}</Badge>
          </div>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Persisted SDK events in timestamp order. Select an event to inspect its normalized and raw fields.</p>
        </div>
        {selectedEventId && !selected ? (
          <div role="status" className="border-b border-warning/15 bg-warning-soft px-5 py-3 text-sm text-warning sm:px-6">
            Referenced evidence <code className="break-all font-mono">{selectedEventId}</code> is not present in this flow response.
          </div>
        ) : null}
        <ol className="max-h-[42rem] divide-y divide-border overflow-auto">
          {ordered.map((event) => {
            const active = selected?.id === event.id;
            return (
              <li key={event.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectEvent(event.event_id)}
                  className={`w-full px-5 py-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 sm:px-6 ${active ? "bg-secondary" : "hover:bg-muted/60"}`}
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="break-words font-mono text-sm font-semibold">{event.event_kind}</span>
                        {event.has_error ? <Badge variant="destructive">Error</Badge> : <Badge variant="outline" className="capitalize text-muted-foreground">{event.status}</Badge>}
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{[event.event_family, event.event_phase, event.operation_id].filter(Boolean).join(" · ")}</p>
                    </div>
                    <time className="shrink-0 font-mono text-[11px] text-muted-foreground" dateTime={event.event_timestamp}>{formatEventTime(event.event_timestamp)}</time>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <EventInspector event={selected} selectedPath={selectedPath} onSelectOperation={onSelectOperation} />
    </div>
  );
}

function EventInspector({ event, selectedPath, onSelectOperation }: { event: RuntimeEvidenceItem | null; selectedPath: string | null; onSelectOperation: (operationId: string) => void }) {
  if (!event) {
    return <aside className="grid min-h-72 place-items-center px-6 py-10 text-center"><div className="max-w-sm"><MousePointerClick className="mx-auto size-7 text-muted-foreground" /><p className="mt-3 font-semibold">Select a runtime event</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Inspect correlation, error, request, database, and structured event metadata without leaving the flow.</p></div></aside>;
  }
  const referencedValue = resolveEvidencePath(event, selectedPath);
  return (
    <aside className="min-w-0 px-5 py-5 sm:px-6" aria-labelledby="event-inspector-heading">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><Braces className="size-4 text-primary" /><h3 id="event-inspector-heading" className="font-semibold">Event inspector</h3></div>
          <p className="mt-2 break-all font-mono text-sm font-semibold">{event.event_id}</p>
        </div>
        {event.has_error ? <CircleAlert className="size-5 shrink-0 text-destructive" /> : <Clock3 className="size-5 shrink-0 text-primary" />}
      </div>

      {selectedPath ? (
        <section className="mt-5 rounded-xl bg-secondary px-4 py-3">
          <p className="text-xs font-semibold text-primary">Referenced field</p>
          <p className="mt-1 break-all font-mono text-xs">{selectedPath}</p>
          {referencedValue === undefined ? (
            <p className="mt-2 text-sm text-muted-foreground">The report path is not present in this returned event.</p>
          ) : (
            <pre className="mt-2 max-h-48 overflow-auto font-mono text-xs leading-5 whitespace-pre-wrap break-words">{JSON.stringify(redactSensitiveData(referencedValue), null, 2)}</pre>
          )}
        </section>
      ) : null}

      <dl className="mt-5 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2">
        <InspectorFact label="Type" value={`${event.event_family} / ${event.event_phase}`} />
        <InspectorFact label="Timestamp" value={formatDateTime(event.event_timestamp)} />
        <InspectorFact label="Duration" value={formatDuration(event.duration_ms ?? null)} />
        <InspectorFact label="Received" value={formatDateTime(event.received_at)} />
        <InspectorFact label="Correlation ID" value={event.correlation_id ?? null} technical />
        <InspectorFact label="Operation ID" value={event.operation_id ?? null} technical />
        <InspectorFact label="Trace ID" value={event.trace_id ?? null} technical />
        <InspectorFact label="Span ID" value={event.span_id ?? null} technical />
        <InspectorFact label="HTTP" value={[event.http_method, event.route ?? event.http_url, event.http_status_code].filter((value) => value !== null && value !== undefined).join(" ") || null} wide />
        <InspectorFact label="Error" value={[event.error_type, event.error_message].filter(Boolean).join(": ") || null} error={event.has_error} wide />
      </dl>
      {event.operation_id ? <Button variant="outline" size="sm" className="mt-4" onClick={() => onSelectOperation(event.operation_id!)}>Open related operation</Button> : null}
      <StructuredData title="Indexed fields" value={event.indexed_fields} />
      <StructuredData title="Event metadata" value={event.metadata_json} />
      {event.classified_event ? <StructuredData title="Classified event" value={event.classified_event} /> : null}
      <StructuredData title="Raw event (sensitive fields redacted)" value={event.raw_event} />
    </aside>
  );
}

function StructuredData({ title, value }: { title: string; value: unknown }) {
  return <details className="mt-4 rounded-xl bg-muted/60 open:bg-muted"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15">{title}</summary><pre className="max-h-96 overflow-auto border-t border-border px-4 py-4 font-mono text-xs leading-5 whitespace-pre-wrap break-words">{JSON.stringify(redactSensitiveData(value), null, 2)}</pre></details>;
}

function InspectorFact({ label, value, technical = false, error = false, wide = false }: { label: string; value: string | null; technical?: boolean; error?: boolean; wide?: boolean }) {
  return <div className={`min-w-0 border-b border-border px-3 py-3 sm:border-r ${wide ? "sm:col-span-2 sm:border-r-0" : ""}`}><dt className="text-[0.68rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">{label}</dt><dd className={`mt-1.5 break-all text-xs ${technical ? "font-mono" : ""} ${error ? "font-semibold text-destructive" : ""}`}>{value ?? "Unavailable"}</dd></div>;
}

function EvidenceMessage({ icon: Icon, title, description, action }: { icon: typeof AlertCircle; title: string; description: string; action?: React.ReactNode }) {
  return <div className="grid min-h-72 place-items-center px-6 py-10 text-center"><div className="max-w-lg"><Icon className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>{action ? <div className="mt-5 flex justify-center">{action}</div> : null}</div></div>;
}

function EvidenceSkeleton() {
  return <div className="grid gap-4 p-5 lg:grid-cols-2 sm:p-6"><div><Skeleton className="h-6 w-44" />{[0, 1, 2].map((item) => <Skeleton key={item} className="mt-3 h-20 w-full" />)}</div><Skeleton className="h-72 w-full" /></div>;
}

function formatEventTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

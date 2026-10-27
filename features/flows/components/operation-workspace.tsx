"use client";

import { useMemo } from "react";
import {
  Braces,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  GitBranch,
  MousePointerClick,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  findOperationByKey,
  flattenOperations,
  type InvestigationOperation,
} from "@/features/flows/investigation-model";
import { formatDateTime, pluralize } from "@/lib/format";

export function OperationWorkspace({
  operations,
  selectedKey,
  onSelectedKeyChange,
}: {
  operations: InvestigationOperation[];
  selectedKey: string | null;
  onSelectedKeyChange: (key: string) => void;
}) {
  const flattened = useMemo(() => flattenOperations(operations), [operations]);
  const selected = findOperationByKey(operations, selectedKey);
  const orderByKey = useMemo(
    () => new Map(flattened.map((operation, index) => [operation.key, index + 1])),
    [flattened],
  );

  return (
    <div id="execution-structure" className="grid min-w-0 scroll-mt-24 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:items-start">
      <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card" aria-labelledby="operations-heading">
        <div className="flex flex-col gap-2 border-b border-border px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <GitBranch className="size-4 text-primary" />
              <h2 id="operations-heading" className="text-lg font-semibold tracking-[-0.015em]">
                Execution structure
              </h2>
            </div>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Reconstructed parent-child operations in backend order. Select a node to inspect its technical fields.
            </p>
          </div>
          <Badge variant="secondary" className="border border-primary/10">
            {pluralize(flattened.length, "operation")}
          </Badge>
        </div>

        {operations.length > 0 ? (
          <div className="p-3 sm:p-4">
            <OperationBranch
              operations={operations}
              selectedKey={selectedKey}
              onSelect={onSelectedKeyChange}
              orderByKey={orderByKey}
            />
          </div>
        ) : (
          <div className="grid min-h-72 place-items-center px-6 py-10 text-center">
            <div className="max-w-sm">
              <GitBranch className="mx-auto size-7 text-muted-foreground" />
              <h3 className="mt-3 font-semibold">No reconstructed operations</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                This case contains no operation nodes. The summary remains available, but there is no operation hierarchy to inspect.
              </p>
            </div>
          </div>
        )}
      </section>

      <OperationInspector operation={selected} />
    </div>
  );
}

function OperationBranch({
  operations,
  selectedKey,
  onSelect,
  orderByKey,
}: {
  operations: InvestigationOperation[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  orderByKey: Map<string, number>;
}) {
  return (
    <ol className="space-y-2">
      {operations.map((operation) => {
        const selected = operation.key === selectedKey;
        const sequence = orderByKey.get(operation.key);
        return (
          <li key={operation.key}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(operation.key)}
              className={`group grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/15 focus-visible:outline-none sm:px-4 ${
                selected
                  ? "bg-secondary text-secondary-foreground"
                  : operation.hasError
                    ? "bg-destructive-soft/60 hover:bg-destructive-soft"
                    : "hover:bg-muted/75"
              }`}
            >
              <span
                className={`grid size-8 place-items-center rounded-lg font-mono text-xs font-semibold ${
                  operation.hasError
                    ? "bg-destructive-soft text-destructive"
                    : "bg-muted text-muted-foreground group-aria-pressed:bg-card group-aria-pressed:text-primary"
                }`}
              >
                {sequence ?? "—"}
              </span>
              <span className="min-w-0">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate font-mono text-sm font-medium">
                    {operation.operationId ?? "Unidentified operation"}
                  </span>
                  {operation.hasError ? (
                    <Badge variant="destructive">Error</Badge>
                  ) : operation.status ? (
                    <Badge variant="outline" className="font-normal text-muted-foreground">
                      {operation.status}
                    </Badge>
                  ) : null}
                </span>
                <span className="mt-1 block truncate text-xs text-muted-foreground">
                  {operation.eventKinds.length > 0
                    ? operation.eventKinds.join(" · ")
                    : "Event kind unavailable"}
                </span>
              </span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="hidden sm:inline">
                  {operation.eventCount === null
                    ? "Events unavailable"
                    : pluralize(operation.eventCount, "event")}
                </span>
                <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
            {operation.children.length > 0 ? (
              <div className="mt-2 ml-4 border-l border-border pl-3 sm:ml-7 sm:pl-4">
                <OperationBranch
                  operations={operation.children}
                  selectedKey={selectedKey}
                  onSelect={onSelect}
                  orderByKey={orderByKey}
                />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function OperationInspector({
  operation,
}: {
  operation: InvestigationOperation | null;
}) {
  return (
    <aside className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card lg:sticky lg:top-24" aria-labelledby="operation-inspector-heading">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <div className="flex items-center gap-2">
          <Braces className="size-4 text-primary" />
          <h2 id="operation-inspector-heading" className="text-lg font-semibold tracking-[-0.015em]">
            Operation inspector
          </h2>
        </div>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Available fields from the persisted reconstruction.
        </p>
      </div>

      {operation ? (
        <div className="min-w-0 px-5 py-5 sm:px-6">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="break-all font-mono text-sm font-semibold">
                {operation.operationId ?? "Unidentified operation"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {operation.parentOperationId
                  ? `Child of ${operation.parentOperationId}`
                  : "Root operation"}
              </p>
            </div>
            {operation.hasError ? (
              <CircleAlert className="size-5 shrink-0 text-destructive" aria-label="Operation has errors" />
            ) : (
              <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="No operation error recorded" />
            )}
          </div>

          <dl className="mt-5 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <InspectorField label="Status" value={operation.status} />
            <InspectorField
              label="Errors"
              value={operation.errorCount === 0 ? "None recorded" : pluralize(operation.errorCount, "error")}
              error={operation.errorCount > 0}
            />
            <InspectorField label="Started" value={formatOptionalDate(operation.startedAt)} />
            <InspectorField label="Completed" value={formatOptionalDate(operation.completedAt)} />
            <InspectorField
              label="Event count"
              value={operation.eventCount === null ? null : String(operation.eventCount)}
            />
            <InspectorField label="Parent operation" value={operation.parentOperationId} technical />
          </dl>

          <InspectorList title="Event kinds" values={operation.eventKinds} />
          <InspectorList title="Evidence event IDs" values={operation.eventIds} technical />

          <details className="mt-6 rounded-xl bg-muted/60 open:bg-muted">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15">
              Raw reconstructed operation
            </summary>
            <pre className="max-h-96 overflow-auto border-t border-border px-4 py-4 font-mono text-xs leading-5 whitespace-pre-wrap break-words text-foreground">
              {JSON.stringify(operation.raw, null, 2)}
            </pre>
          </details>
        </div>
      ) : (
        <div className="grid min-h-72 place-items-center px-6 py-10 text-center">
          <div className="max-w-xs">
            <MousePointerClick className="mx-auto size-7 text-muted-foreground" />
            <h3 className="mt-3 font-semibold">Select an operation</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Choose a node in the execution structure to inspect its hierarchy, timing, event references, and raw reconstructed fields.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}

function InspectorField({
  label,
  value,
  technical = false,
  error = false,
}: {
  label: string;
  value: string | null;
  technical?: boolean;
  error?: boolean;
}) {
  return (
    <div className="min-w-0 border-b border-border px-3 py-3 last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-last-child(-n+2)]:border-b-0 lg:border-r-0 lg:[&:nth-last-child(-n+2)]:border-b lg:last:border-b-0 xl:[&:nth-child(odd)]:border-r xl:[&:nth-last-child(-n+2)]:border-b-0">
      <dt className="text-[0.68rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </dt>
      <dd className={`mt-1.5 break-all text-xs ${technical ? "font-mono" : ""} ${error ? "font-semibold text-destructive" : ""}`}>
        {value ?? "Unavailable"}
      </dd>
    </div>
  );
}

function InspectorList({
  title,
  values,
  technical = false,
}: {
  title: string;
  values: string[];
  technical?: boolean;
}) {
  return (
    <section className="mt-6">
      <h3 className="text-sm font-semibold">{title}</h3>
      {values.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {values.map((value, index) => (
            <li
              key={`${value}-${index}`}
              className={`max-w-full break-all rounded-lg bg-muted px-2.5 py-1.5 text-xs ${technical ? "font-mono" : ""}`}
            >
              {value}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Unavailable in this reconstruction.</p>
      )}
    </section>
  );
}

function formatOptionalDate(value: string | null) {
  return value ? formatDateTime(value) : null;
}

"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileWarning,
  History,
  Link2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DiagnosticEvidenceReference } from "@/features/diagnostics/api";
import type { DiagnosticReport } from "@/features/diagnostics/api";
import {
  diagnosticReportMatchesFlow,
  evidenceReferenceLabel,
  sortDiagnosticItems,
} from "@/features/diagnostics/diagnostic-model";
import {
  useDiagnosticReports,
  useLatestDiagnostic,
  useRefreshDiagnostic,
} from "@/features/diagnostics/hooks/use-diagnostics";
import { getInvestigationSectionError } from "@/features/flows/investigation-section-error";
import { pluralize } from "@/lib/format";

export function DiagnosticsPanel({
  projectId,
  flowId,
  reconstructedCaseId,
  reconstructionVersion,
  evidenceHash,
  enabled,
  onOpenEvidence,
  selectedItemId,
  onSelectedItemIdChange,
  selectedReportId,
  onSelectedReportIdChange,
  onAnalyze,
  analyzingReportId,
}: {
  projectId: string;
  flowId: string;
  reconstructedCaseId: string;
  reconstructionVersion: number;
  evidenceHash: string;
  enabled: boolean;
  onOpenEvidence: (reference: DiagnosticEvidenceReference) => void;
  selectedItemId: string | null;
  onSelectedItemIdChange: (itemId: string) => void;
  selectedReportId: string | null;
  onSelectedReportIdChange: (reportId: string | null) => void;
  onAnalyze: (report: DiagnosticReport) => void;
  analyzingReportId: string | null;
}) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const report = useLatestDiagnostic(projectId, flowId, enabled);
  const reports = useDiagnosticReports(projectId, flowId, enabled && historyOpen);
  const refresh = useRefreshDiagnostic(projectId, flowId);
  const selectedReport = selectedReportId
    ? reports.data?.find((candidate) => candidate.report_id === selectedReportId) ?? null
    : null;
  const activeReport = selectedReport ?? report.data ?? null;
  const items = useMemo(
    () => sortDiagnosticItems(activeReport?.items ?? []),
    [activeReport?.items],
  );

  if (report.isPending && enabled) return <PanelSkeleton />;
  if (report.error) {
    const state = getInvestigationSectionError(report.error, "diagnostic findings");
    return (
      <PanelMessage
        icon={AlertCircle}
        title={state.title}
        description={state.description}
        action={state.retryable ? <Button variant="outline" onClick={() => void report.refetch()}>Try again</Button> : undefined}
      />
    );
  }
  if (!activeReport) {
    return (
      <PanelMessage
        icon={FileWarning}
        title="No diagnostic report available"
        description="No persisted deterministic report exists for this reconstructed flow. Running diagnostics evaluates the backend rules against the current evidence."
        action={
          <Button onClick={() => refresh.mutate()} disabled={refresh.isPending}>
            <ShieldCheck data-icon="inline-start" />
            {refresh.isPending ? "Running diagnostics…" : "Run diagnostics"}
          </Button>
        }
        error={refresh.error ? errorMessage(refresh.error, "Diagnostics could not be produced.") : null}
      />
    );
  }
  if (!diagnosticReportMatchesFlow(activeReport, {
    reconstructedCaseId,
    flowId,
    reconstructionVersion,
    evidenceHash,
  })) {
    return (
      <PanelMessage
        icon={AlertCircle}
        title="Diagnostic identity mismatch"
        description="The persisted report points to a different reconstructed case or flow. It has not been displayed."
      />
    );
  }

  const selected = items.find((item) => item.item_id === selectedItemId) ?? null;
  const findings = activeReport.summary.finding_count;

  return (
    <div className="min-w-0">
      <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {findings === 0 ? (
              <CheckCircle2 className="size-5 text-success" />
            ) : (
              <FileWarning className="size-5 text-warning" />
            )}
            <h3 className="font-semibold">
              {findings === 0 ? "No issues detected" : pluralize(findings, "finding")}
            </h3>
            <Badge variant="outline" className="capitalize">{activeReport.summary.coverage} coverage</Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
            Deterministic output from ruleset version {activeReport.diagnostic_ruleset_version}; observations and context gaps are shown separately from findings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => onAnalyze(activeReport)}
            disabled={analyzingReportId === activeReport.report_id}
          >
            <Sparkles data-icon="inline-start" />
            {analyzingReportId === activeReport.report_id ? "Analyzing…" : "Analyze with AI"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setHistoryOpen((current) => !current)} aria-expanded={historyOpen}>
            <History data-icon="inline-start" /> Choose report
          </Button>
          <Button variant="outline" size="sm" onClick={() => refresh.mutate(undefined, { onSuccess: () => onSelectedReportIdChange(null) })} disabled={refresh.isPending}>
            <RefreshCw data-icon="inline-start" className={refresh.isPending ? "animate-spin" : ""} />
            {refresh.isPending ? "Refreshing…" : "Refresh report"}
          </Button>
        </div>
      </div>

      {historyOpen ? (
        <ReportSelector
          reports={reports.data}
          isPending={reports.isPending}
          error={reports.error}
          selectedReportId={activeReport.report_id}
          flowIdentity={{ reconstructedCaseId, flowId, reconstructionVersion, evidenceHash }}
          onSelect={(reportId) => {
            onSelectedReportIdChange(reportId);
            setHistoryOpen(false);
          }}
          onRetry={() => void reports.refetch()}
        />
      ) : null}

      {refresh.error ? (
        <p role="alert" className="border-b border-destructive/15 bg-destructive-soft px-5 py-3 text-sm text-destructive sm:px-6">
          {errorMessage(refresh.error, "The diagnostic report could not be refreshed.")}
        </p>
      ) : null}

      {items.length > 0 ? (
        <div className="grid min-w-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(22rem,1.1fr)]">
          <ol className="min-w-0 divide-y divide-border border-b border-border lg:border-r lg:border-b-0">
            {items.map((item) => {
              const selectedItem = selected?.item_id === item.item_id;
              return (
                <li key={item.item_id}>
                  <button
                    type="button"
                    aria-pressed={selectedItem}
                    onClick={() => onSelectedItemIdChange(item.item_id)}
                    className={`w-full px-5 py-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 sm:px-6 ${selectedItem ? "bg-secondary" : "hover:bg-muted/60"}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={item.severity} />
                      <Badge variant="outline" className="capitalize text-muted-foreground">{item.kind.replace("_", " ")}</Badge>
                    </div>
                    <p className="mt-2 font-semibold">{item.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                  </button>
                </li>
              );
            })}
          </ol>
          <FindingInspector item={selected} onOpenEvidence={onOpenEvidence} />
        </div>
      ) : (
        <div className="px-5 py-10 text-center sm:px-6">
          <CheckCircle2 className="mx-auto size-7 text-success" />
          <p className="mt-3 font-semibold">The report contains no findings or observations</p>
          <p className="mt-1 text-sm text-muted-foreground">This means the current rules detected no issues in the evidence they could evaluate.</p>
        </div>
      )}

      <details className="border-t border-border px-5 py-4 sm:px-6">
        <summary className="cursor-pointer text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/15">
          Coverage and report identity
        </summary>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activeReport.availability.map((entry) => (
            <div key={entry.context} className="rounded-xl bg-muted/65 px-4 py-3">
              <dt className="text-xs font-medium capitalize text-muted-foreground">{entry.context.replace("_", " ")}</dt>
              <dd className="mt-1 text-sm font-semibold capitalize">{entry.availability}</dd>
              {entry.reason ? <p className="mt-1 text-xs leading-5 text-muted-foreground">{entry.reason}</p> : null}
            </div>
          ))}
        </dl>
        <div className="mt-4 space-y-1 break-all font-mono text-xs text-muted-foreground">
          <p>Report ID: {activeReport.report_id}</p>
          <p>Internal project UUID: {activeReport.project_id}</p>
          <p>Evidence hash: {activeReport.evidence_hash}</p>
        </div>
      </details>
    </div>
  );
}

function ReportSelector({
  reports,
  isPending,
  error,
  selectedReportId,
  flowIdentity,
  onSelect,
  onRetry,
}: {
  reports: DiagnosticReport[] | undefined;
  isPending: boolean;
  error: unknown;
  selectedReportId: string;
  flowIdentity: {
    reconstructedCaseId: string;
    flowId: string;
    reconstructionVersion: number;
    evidenceHash: string;
  };
  onSelect: (reportId: string) => void;
  onRetry: () => void;
}) {
  return (
    <section className="border-b border-border bg-muted/45 px-5 py-4 sm:px-6" aria-labelledby="report-selector-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 id="report-selector-heading" className="text-sm font-semibold">Persisted reports</h4>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Only reports matching the current reconstructed case, version, and evidence hash can be analyzed.</p>
        </div>
        <Badge variant="outline">Up to 100 reports</Badge>
      </div>
      {isPending ? (
        <div className="mt-4 space-y-2"><Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-full" /></div>
      ) : error ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card px-4 py-3"><p className="text-sm text-destructive">{errorMessage(error, "Report history could not load.")}</p><Button variant="outline" size="sm" onClick={onRetry}>Try again</Button></div>
      ) : reports && reports.length > 0 ? (
        <ul className="mt-4 max-h-64 divide-y divide-border overflow-auto rounded-xl border border-border bg-card">
          {reports.map((candidate) => {
            const usable = diagnosticReportMatchesFlow(candidate, flowIdentity);
            const selected = candidate.report_id === selectedReportId;
            return (
              <li key={candidate.report_id}>
                <button
                  type="button"
                  disabled={!usable}
                  aria-pressed={selected}
                  onClick={() => onSelect(candidate.report_id)}
                  className={`flex w-full min-w-0 items-center justify-between gap-4 px-4 py-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-55 ${selected ? "bg-secondary" : usable ? "hover:bg-muted/70" : ""}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-xs font-semibold">{candidate.report_id}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">Ruleset v{candidate.diagnostic_ruleset_version} · reconstruction v{candidate.reconstruction_version}</span>
                  </span>
                  <Badge variant="outline" className={usable ? "border-success/15 bg-success-soft text-success" : "text-muted-foreground"}>{selected ? "Selected" : usable ? "Current evidence" : "Older evidence"}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No persisted reports were returned for this flow.</p>
      )}
    </section>
  );
}

function FindingInspector({
  item,
  onOpenEvidence,
}: {
  item: ReturnType<typeof sortDiagnosticItems>[number] | null;
  onOpenEvidence: (reference: DiagnosticEvidenceReference) => void;
}) {
  if (!item) {
    return (
      <div className="grid min-h-64 place-items-center px-6 py-10 text-center">
        <div className="max-w-sm">
          <Link2 className="mx-auto size-7 text-muted-foreground" />
          <p className="mt-3 font-semibold">Select a diagnostic item</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Inspect its rule identity and follow only the evidence references supplied by the backend.</p>
        </div>
      </div>
    );
  }
  return (
    <aside className="min-w-0 px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={item.severity} />
        <Badge variant="outline" className="capitalize">{item.kind.replace("_", " ")}</Badge>
      </div>
      <h4 className="mt-3 text-lg font-semibold tracking-[-0.015em]">{item.title}</h4>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
      <dl className="mt-5 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2">
        <Fact label="Rule" value={item.rule_id} technical />
        <Fact label="Rule version" value={String(item.rule_version)} />
        <Fact label="Item ID" value={item.item_id} technical wide />
      </dl>
      <h5 className="mt-6 text-sm font-semibold">Supporting evidence</h5>
      <ul className="mt-2 space-y-2">
        {item.evidence_references.map((reference, index) => (
          <li key={`${reference.evidence_type}-${reference.record_id}-${index}`} className="rounded-xl bg-muted/65 px-4 py-3">
            <p className="break-all font-mono text-xs">{reference.record_id}</p>
            <p className="mt-1 text-xs capitalize text-muted-foreground">{reference.evidence_type.replace("_", " ")}{reference.path ? ` · ${reference.path}` : ""}</p>
            <Button variant="link" size="sm" className="mt-1 px-0" onClick={() => onOpenEvidence(reference)}>
              {evidenceReferenceLabel(reference)}
            </Button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function SeverityBadge({ severity }: { severity: "info" | "warning" | "error" | "critical" }) {
  const className = severity === "critical" || severity === "error"
    ? "border-destructive/20 bg-destructive-soft text-destructive"
    : severity === "warning"
      ? "border-warning/20 bg-warning-soft text-warning"
      : "border-primary/15 bg-secondary text-primary";
  return <Badge variant="outline" className={`capitalize ${className}`}>{severity}</Badge>;
}

function Fact({ label, value, technical = false, wide = false }: { label: string; value: string; technical?: boolean; wide?: boolean }) {
  return <div className={`min-w-0 border-b border-border px-3 py-3 sm:border-r sm:last:border-b-0 ${wide ? "sm:col-span-2 sm:border-r-0" : ""}`}><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`mt-1 break-all text-xs ${technical ? "font-mono" : ""}`}>{value}</dd></div>;
}

function PanelMessage({ icon: Icon, title, description, action, error }: { icon: typeof AlertCircle; title: string; description: string; action?: React.ReactNode; error?: string | null }) {
  return <div className="grid min-h-72 place-items-center px-6 py-10 text-center"><div className="max-w-lg"><Icon className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>{action ? <div className="mt-5 flex justify-center">{action}</div> : null}{error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}</div></div>;
}

function PanelSkeleton() {
  return <div className="p-5 sm:p-6"><Skeleton className="h-6 w-52" /><Skeleton className="mt-3 h-4 w-full max-w-xl" /><div className="mt-6 grid gap-3 lg:grid-cols-2"><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div></div>;
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

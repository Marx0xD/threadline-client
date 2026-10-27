"use client";

import { useState } from "react";
import {
  AlertCircle,
  Braces,
  Code2,
  FileCode2,
  GitCommitHorizontal,
  Link2Off,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSourceLink, useSourceSnapshot } from "@/features/source/hooks/use-source";
import { getInvestigationSectionError } from "@/features/flows/investigation-section-error";
import { findSnapshotFile, formatSourceRange } from "@/features/source/source-model";
import { formatDateTime, pluralize } from "@/lib/format";

export function SourceContextPanel({ projectId, flowId, reconstructedCaseId, enabled }: { projectId: string; flowId: string; reconstructedCaseId: string; enabled: boolean }) {
  const link = useSourceLink(projectId, flowId, enabled);
  const [loadSnapshot, setLoadSnapshot] = useState(false);
  const snapshotHash = link.data?.source_snapshot?.snapshot_hash ?? "";
  const snapshot = useSourceSnapshot(projectId, snapshotHash, enabled && loadSnapshot);

  if (link.isPending && enabled) return <SourceSkeleton />;
  if (link.error) {
    const state = getInvestigationSectionError(link.error, "source context");
    return <SourceMessage icon={AlertCircle} title={state.title} description={state.description} action={state.retryable ? <Button variant="outline" onClick={() => void link.refetch()}>Try again</Button> : undefined} />;
  }
  if (!link.data) return <SourceMessage icon={Link2Off} title="Source link unavailable" description="No source-linking record exists for this flow. The runtime evidence remains available, but Threadline cannot associate it with indexed source metadata." />;
  if (link.data.reconstructed_flow_case_id !== reconstructedCaseId) return <SourceMessage icon={AlertCircle} title="Source identity mismatch" description="The source link points to a different reconstructed case and has not been displayed." />;

  const sourceFile = link.data.matched_source_file;
  const sourceSymbol = link.data.matched_source_symbol;
  const sourceRoute = link.data.matched_source_route;
  const indexedFile = findSnapshotFile(snapshot.data, link.data.matched_source_file_id);
  const resolved = link.data.status === "matched" && sourceFile;

  if (!resolved) {
    return <SourceMessage icon={Link2Off} title={sourceStatusTitle(link.data.status)} description={`Threadline has a source-link record with status “${link.data.status}”, but no unambiguous source file is attached. Runtime clues and candidates are available below.`} details={<SourceClues clues={link.data.runtime_clues} candidates={link.data.candidates} />} />;
  }

  return (
    <div className="min-w-0">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><FileCode2 className="size-5 text-primary" /><h3 className="font-semibold">Source context</h3><Badge variant="outline" className="capitalize">{link.data.status}</Badge></div>
            <p className="mt-2 break-all font-mono text-sm font-semibold">{sourceFile.relative_path}</p>
            <p className="mt-1 text-sm text-muted-foreground">{sourceFile.language} · {formatSourceRange(link.data.start_line, link.data.end_line)}</p>
          </div>
          {link.data.source_snapshot ? <div className="text-right text-xs text-muted-foreground"><p className="inline-flex items-center gap-1.5"><GitCommitHorizontal className="size-4" />{link.data.source_snapshot.head_commit ? shortHash(link.data.source_snapshot.head_commit) : "Commit unavailable"}</p><p className="mt-1">{link.data.source_snapshot.is_dirty ? "Dirty working tree" : "Clean snapshot"}</p></div> : null}
        </div>
      </div>

      <div className="grid min-w-0 lg:grid-cols-[minmax(0,0.85fr)_minmax(22rem,1.15fr)]">
        <section className="min-w-0 border-b border-border px-5 py-5 lg:border-r lg:border-b-0 sm:px-6">
          <h4 className="font-semibold">Matched location</h4>
          <dl className="mt-4 grid overflow-hidden rounded-xl border border-border sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <SourceFact label="File" value={sourceFile.relative_path} technical wide />
            <SourceFact label="Parse status" value={sourceFile.parse_status} />
            <SourceFact label="File hash" value={sourceFile.file_hash} technical />
            <SourceFact label="Symbol" value={sourceSymbol ? `${sourceSymbol.symbol_type}: ${sourceSymbol.qualified_name ?? sourceSymbol.name}` : null} technical wide />
            <SourceFact label="Symbol range" value={sourceSymbol ? formatSourceRange(sourceSymbol.start_line, sourceSymbol.end_line) : null} />
            <SourceFact label="Route" value={sourceRoute ? `${sourceRoute.method} ${sourceRoute.path}` : null} technical />
            <SourceFact label="Handler" value={sourceRoute?.handler ?? null} technical />
            <SourceFact label="Route range" value={sourceRoute ? formatSourceRange(sourceRoute.start_line, sourceRoute.end_line) : null} />
          </dl>
          <SourceClues clues={link.data.runtime_clues} candidates={link.data.candidates} />
        </section>

        <section className="min-w-0 px-5 py-5 sm:px-6" aria-labelledby="source-viewer-heading">
          <div className="flex items-center gap-2"><Code2 className="size-4 text-primary" /><h4 id="source-viewer-heading" className="font-semibold">Indexed source metadata</h4></div>
          <div className="mt-4 rounded-xl bg-muted/65 px-4 py-4">
            <p className="text-sm font-semibold">Exact source content is not available to the web client</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">The backend currently retrieves exact lines only through an ingestion-authenticated SDK WebSocket. It exposes no owner-authenticated HTTP endpoint that this browser can call safely.</p>
          </div>
          {!loadSnapshot ? (
            <Button variant="outline" className="mt-5" onClick={() => setLoadSnapshot(true)} disabled={!snapshotHash}>
              <Braces data-icon="inline-start" /> Load indexed file context
            </Button>
          ) : snapshot.isPending ? <div className="mt-5"><Skeleton className="h-5 w-44" /><Skeleton className="mt-3 h-36 w-full" /></div>
          : snapshot.error ? <p role="alert" className="mt-5 text-sm text-destructive">{snapshot.error instanceof Error ? snapshot.error.message : "The source snapshot could not be loaded."}</p>
          : !snapshot.data ? <p className="mt-5 text-sm text-muted-foreground">The linked source snapshot is no longer available.</p>
          : !indexedFile ? <p className="mt-5 text-sm text-muted-foreground">The matched file is absent from the returned snapshot.</p>
          : <div className="mt-5"><div className="flex flex-wrap items-center justify-between gap-2"><h5 className="text-sm font-semibold">Symbols in matched file</h5><Badge variant="secondary">{pluralize(indexedFile.source_symbols.length, "symbol")}</Badge></div>{indexedFile.source_symbols.length > 0 ? <ul className="mt-2 max-h-80 divide-y divide-border overflow-auto rounded-xl border border-border">{indexedFile.source_symbols.map((symbol) => <li key={symbol.id} className="px-4 py-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all font-mono text-xs font-semibold">{symbol.qualified_name ?? symbol.name}</span><span className="text-xs text-muted-foreground">{formatSourceRange(symbol.start_line, symbol.end_line)}</span></div><p className="mt-1 text-xs capitalize text-muted-foreground">{symbol.symbol_type}</p></li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">No symbols were indexed for this file.</p>}</div>}
          {link.data.source_snapshot ? <p className="mt-5 break-all font-mono text-[11px] leading-5 text-muted-foreground">Snapshot {link.data.source_snapshot.snapshot_hash}<br />Created {formatDateTime(link.data.source_snapshot.created_at)}</p> : null}
        </section>
      </div>
    </div>
  );
}

function SourceClues({ clues, candidates }: { clues: Record<string, string | null>; candidates: Record<string, string | null>[] }) {
  return <details className="mt-5 rounded-xl bg-muted/60"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/15">Linking clues and candidates</summary><div className="border-t border-border px-4 py-4"><dl className="grid gap-2 sm:grid-cols-2">{Object.entries(clues).map(([key, value]) => <div key={key}><dt className="text-xs capitalize text-muted-foreground">{key.replaceAll("_", " ")}</dt><dd className="mt-0.5 break-all font-mono text-xs">{value ?? "Unavailable"}</dd></div>)}</dl><p className="mt-4 text-xs text-muted-foreground">{pluralize(candidates.length, "candidate")} returned by source linking.</p></div></details>;
}

function SourceFact({ label, value, technical = false, wide = false }: { label: string; value: string | null; technical?: boolean; wide?: boolean }) { return <div className={`min-w-0 border-b border-border px-3 py-3 sm:border-r lg:border-r-0 xl:border-r ${wide ? "sm:col-span-2 sm:border-r-0 lg:col-span-1 xl:col-span-2 xl:border-r-0" : ""}`}><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`mt-1 break-all text-xs ${technical ? "font-mono" : ""}`}>{value ?? "Unavailable"}</dd></div>; }
function SourceMessage({ icon: Icon, title, description, action, details }: { icon: typeof AlertCircle; title: string; description: string; action?: React.ReactNode; details?: React.ReactNode }) { return <div className="px-6 py-10 text-center"><div className="mx-auto max-w-lg"><Icon className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>{action ? <div className="mt-5 flex justify-center">{action}</div> : null}{details ? <div className="text-left">{details}</div> : null}</div></div>; }
function SourceSkeleton() { return <div className="p-5 sm:p-6"><Skeleton className="h-6 w-44" /><Skeleton className="mt-3 h-4 w-72 max-w-full" /><div className="mt-6 grid gap-4 lg:grid-cols-2"><Skeleton className="h-64 w-full" /><Skeleton className="h-64 w-full" /></div></div>; }
function sourceStatusTitle(status: string) { return status === "ambiguous" ? "Source link is ambiguous" : status === "waiting_snapshot" ? "Source snapshot is pending" : status === "insufficient_runtime_clues" ? "Runtime clues are insufficient" : status === "conflict" ? "Source version is conflicted" : "Source context is unavailable"; }
function shortHash(value: string) { return value.length > 12 ? value.slice(0, 12) : value; }

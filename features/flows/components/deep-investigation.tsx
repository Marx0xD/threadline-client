"use client";

import { useState } from "react";
import { Activity, Database, FileCode2, ShieldCheck, Sparkles } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIAnalysisPanel } from "@/features/ai-analysis/components/ai-analysis-panel";
import { useAIAnalysis } from "@/features/ai-analysis/hooks/use-ai-analysis";
import type { DiagnosticEvidenceReference } from "@/features/diagnostics/api";
import type { DiagnosticReport } from "@/features/diagnostics/api";
import { DiagnosticsPanel } from "@/features/diagnostics/components/diagnostics-panel";
import { diagnosticReportMatchesFlow } from "@/features/diagnostics/diagnostic-model";
import { DatabaseActivity } from "@/features/evidence/components/database-activity";
import { RuntimeEvidencePanel } from "@/features/evidence/components/runtime-evidence-panel";
import { normalizeDatabaseSummary } from "@/features/evidence/evidence-model";
import { useFlowEvidence } from "@/features/evidence/hooks/use-evidence";
import type { FlowCase } from "@/features/flows/api";
import { SourceContextPanel } from "@/features/source/components/source-context-panel";

type InvestigationTab = "findings" | "evidence" | "database" | "source" | "ai";

export function DeepInvestigation({
  projectId,
  flowId,
  flow,
  onSelectOperation,
}: {
  projectId: string;
  flowId: string;
  flow: FlowCase;
  onSelectOperation: (operationId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<InvestigationTab>("findings");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedEvidencePath, setSelectedEvidencePath] = useState<string | null>(null);
  const [selectedDiagnosticItemId, setSelectedDiagnosticItemId] = useState<string | null>(null);
  const [selectedDiagnosticReportId, setSelectedDiagnosticReportId] = useState<string | null>(null);
  const [analysisReport, setAnalysisReport] = useState<DiagnosticReport | null>(null);
  const aiAnalysis = useAIAnalysis();
  const evidence = useFlowEvidence(
    projectId,
    flowId,
    activeTab === "evidence" || activeTab === "database",
  );
  const databaseSummary = normalizeDatabaseSummary(flow.case_file.db);

  function selectEvent(eventId: string, path: string | null = null) {
    setSelectedEventId(eventId);
    setSelectedEvidencePath(path);
    setActiveTab("evidence");
  }

  function selectOperation(operationId: string) {
    onSelectOperation(operationId);
    document.getElementById("execution-structure")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function followReference(reference: DiagnosticEvidenceReference) {
    if (reference.evidence_type === "operation") {
      selectOperation(reference.record_id);
      return;
    }
    if (reference.evidence_type === "reconstructed_case") {
      document.getElementById("flow-summary-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    selectEvent(reference.record_id, reference.path ?? null);
  }

  function analyzeReport(report: DiagnosticReport) {
    if (!diagnosticReportMatchesFlow(report, {
      reconstructedCaseId: flow.id,
      flowId,
      reconstructionVersion: flow.reconstruction_version,
      evidenceHash: flow.evidence_hash,
    })) return;

    aiAnalysis.reset();
    setSelectedDiagnosticReportId(report.report_id);
    setAnalysisReport(report);
    setActiveTab("ai");
    aiAnalysis.mutate({
      internalProjectId: report.project_id,
      flowId,
      diagnosticReportId: report.report_id,
    });
  }

  function openDiagnosticItem(itemId: string) {
    if (analysisReport) setSelectedDiagnosticReportId(analysisReport.report_id);
    setSelectedDiagnosticItemId(itemId);
    setActiveTab("findings");
  }

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card" aria-labelledby="deep-investigation-heading">
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <h2 id="deep-investigation-heading" className="text-lg font-semibold tracking-[-0.015em]">Deep investigation</h2>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">Move from deterministic findings to their supporting runtime evidence, database telemetry, and source metadata without leaving this flow.</p>
      </div>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as InvestigationTab)}>
        <div className="overflow-x-auto border-b border-border px-3 sm:px-5">
          <TabsList variant="line" className="min-w-max py-2">
            <TabsTrigger value="findings"><ShieldCheck /> Findings</TabsTrigger>
            <TabsTrigger value="evidence"><Activity /> Runtime evidence</TabsTrigger>
            <TabsTrigger value="database"><Database /> Database</TabsTrigger>
            <TabsTrigger value="source"><FileCode2 /> Source context</TabsTrigger>
            <TabsTrigger value="ai"><Sparkles /> AI analysis</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="findings">
          <DiagnosticsPanel
            projectId={projectId}
            flowId={flowId}
            reconstructedCaseId={flow.id}
            reconstructionVersion={flow.reconstruction_version}
            evidenceHash={flow.evidence_hash}
            enabled={activeTab === "findings"}
            onOpenEvidence={followReference}
            selectedItemId={selectedDiagnosticItemId}
            onSelectedItemIdChange={setSelectedDiagnosticItemId}
            selectedReportId={selectedDiagnosticReportId}
            onSelectedReportIdChange={setSelectedDiagnosticReportId}
            onAnalyze={analyzeReport}
            analyzingReportId={aiAnalysis.isPending ? analysisReport?.report_id ?? null : null}
          />
        </TabsContent>
        <TabsContent value="evidence">
          <RuntimeEvidencePanel events={evidence.data} isPending={evidence.isPending} error={evidence.error} selectedEventId={selectedEventId} selectedPath={selectedEvidencePath} onSelectEvent={(eventId) => selectEvent(eventId)} onSelectOperation={selectOperation} onRetry={() => void evidence.refetch()} />
        </TabsContent>
        <TabsContent value="database">
          <DatabaseActivity summary={databaseSummary} events={evidence.data} isPending={evidence.isPending} error={evidence.error} selectedEventId={selectedEventId} onInspectEvent={(eventId) => selectEvent(eventId)} onRetry={() => void evidence.refetch()} />
        </TabsContent>
        <TabsContent value="source">
          <SourceContextPanel projectId={projectId} flowId={flowId} reconstructedCaseId={flow.id} enabled={activeTab === "source"} />
        </TabsContent>
        <TabsContent value="ai">
          <AIAnalysisPanel
            report={analysisReport}
            analysis={aiAnalysis.data}
            isPending={aiAnalysis.isPending}
            error={aiAnalysis.error}
            onRetry={() => analysisReport && analyzeReport(analysisReport)}
            onOpenFindings={() => setActiveTab("findings")}
            onOpenDiagnostic={openDiagnosticItem}
            onOpenEvidence={followReference}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}

import type {
  DiagnosticEvidenceReference,
  DiagnosticItem,
  DiagnosticReport,
} from "@/features/diagnostics/api";

const severityOrder: Record<DiagnosticItem["severity"], number> = {
  critical: 4,
  error: 3,
  warning: 2,
  info: 1,
};

export function sortDiagnosticItems(items: DiagnosticItem[]) {
  return [...items].sort(
    (left, right) => severityOrder[right.severity] - severityOrder[left.severity],
  );
}

export function diagnosticReportMatchesFlow(
  report: DiagnosticReport,
  flow: {
    reconstructedCaseId: string;
    flowId: string;
    reconstructionVersion: number;
    evidenceHash: string;
  },
) {
  return (
    report.flow_id === flow.flowId &&
    report.reconstructed_flow_case_id === flow.reconstructedCaseId &&
    report.reconstruction_version === flow.reconstructionVersion &&
    report.evidence_hash === flow.evidenceHash
  );
}

export function evidenceReferenceLabel(reference: DiagnosticEvidenceReference) {
  switch (reference.evidence_type) {
    case "runtime_event":
      return "Open runtime event";
    case "operation":
      return "Open operation";
    case "database_insight":
      return "Open database evidence";
    case "reconstructed_case":
      return "Open reconstructed case";
  }
}

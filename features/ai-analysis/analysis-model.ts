import type {
  AIDebugAnalysis,
  AIHypothesis,
  AIKeyFinding,
  AINextInvestigation,
  AIUncertainty,
} from "@/features/ai-analysis/api";
import type {
  DiagnosticEvidenceReference,
  DiagnosticReport,
} from "@/features/diagnostics/api";

export type NormalizedAIAnalysis = {
  summary: string;
  keyFindings: AIKeyFinding[];
  hypotheses: AIHypothesis[];
  uncertainties: AIUncertainty[];
  nextInvestigations: AINextInvestigation[];
};

export type ResolvedAIReference =
  | { kind: "diagnostic"; itemId: string }
  | { kind: "evidence"; reference: DiagnosticEvidenceReference };

export type AIAnalysisError = {
  title: string;
  description: string;
  retryable: boolean;
};

export function normalizeAIAnalysis(
  analysis: AIDebugAnalysis,
): NormalizedAIAnalysis {
  return {
    summary: analysis.summary,
    keyFindings: analysis.key_findings ?? [],
    hypotheses: analysis.hypotheses ?? [],
    uncertainties: analysis.uncertainties ?? [],
    nextInvestigations: analysis.next_investigations ?? [],
  };
}

export function resolveAIReference(
  value: string,
  report: DiagnosticReport,
  preferredKind?: ResolvedAIReference["kind"],
): ResolvedAIReference | null {
  if (!preferredKind || preferredKind === "diagnostic") {
    const diagnosticItem = report.items.find((item) => item.item_id === value);
    if (diagnosticItem) return { kind: "diagnostic", itemId: diagnosticItem.item_id };
  }

  if (!preferredKind || preferredKind === "evidence") {
    for (const item of report.items) {
      const evidence = item.evidence_references.find(
        (reference) => reference.record_id === value,
      );
      if (evidence) return { kind: "evidence", reference: evidence };
    }
  }
  return null;
}

export function formatAIConfidence(value: number) {
  const bounded = Math.min(1, Math.max(0, value));
  return `AI-estimated confidence ${Math.round(bounded * 100)}%`;
}

export function getAIAnalysisError(error: unknown): AIAnalysisError {
  const status = getStatus(error);
  if (status === 401) {
    return {
      title: "Your session has expired",
      description: "Sign in again before requesting AI analysis.",
      retryable: false,
    };
  }
  if (status === 403) {
    return {
      title: "AI analysis is inaccessible",
      description: "The signed-in account cannot analyze this project.",
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      title: "Flow or diagnostic report was not found",
      description: "Return to Findings and refresh diagnostics before retrying analysis.",
      retryable: false,
    };
  }
  if (status === 409) {
    return {
      title: "Diagnostic report no longer matches this flow",
      description: "Return to Findings, refresh diagnostics, and analyze the new persisted report.",
      retryable: false,
    };
  }
  if (status === 502) {
    return {
      title: "The AI provider returned an invalid analysis",
      description: "Threadline rejected the response because it did not match the structured analysis contract. You can retry deliberately.",
      retryable: true,
    };
  }
  if (status === 0) {
    return {
      title: "AI analysis could not reach Threadline",
      description: "Check the backend connection and retry when it is available.",
      retryable: true,
    };
  }
  return {
    title: "AI analysis could not be completed",
    description: error instanceof Error
      ? error.message
      : "The configured AI provider failed to complete this analysis.",
    retryable: true,
  };
}

function getStatus(error: unknown) {
  return error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
    ? error.status
    : null;
}

"use client";

import { useMutation } from "@tanstack/react-query";
import {
  analyzeFlowWithAI,
  type AIAnalysisIdentity,
} from "@/features/ai-analysis/api";

export const aiAnalysisKeys = {
  all: ["ai-analysis"] as const,
  report: (identity: AIAnalysisIdentity) =>
    [
      "ai-analysis",
      "project",
      identity.internalProjectId,
      "flow",
      identity.flowId,
      "report",
      identity.diagnosticReportId,
    ] as const,
};

export function useAIAnalysis() {
  return useMutation({
    mutationFn: (identity: AIAnalysisIdentity) => analyzeFlowWithAI(identity),
  });
}

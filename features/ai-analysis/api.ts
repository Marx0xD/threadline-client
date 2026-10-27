import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";
import { requestAIAnalysis } from "@/features/ai-analysis/analysis-detail";

export { aiAnalysisPath, requestAIAnalysis } from "@/features/ai-analysis/analysis-detail";

export type AIDebugAnalysis = components["schemas"]["AIDebugAnalysis"];
export type AIKeyFinding = components["schemas"]["AIKeyFinding"];
export type AIHypothesis = components["schemas"]["AIHypothesis"];
export type AIUncertainty = components["schemas"]["AIUncertainty"];
export type AINextInvestigation = components["schemas"]["AINextInvestigation"];

export type AIAnalysisIdentity = {
  internalProjectId: string;
  flowId: string;
  diagnosticReportId: string;
};

export function analyzeFlowWithAI(identity: AIAnalysisIdentity) {
  return requestAIAnalysis<AIDebugAnalysis>(
    apiRequest,
    identity.internalProjectId,
    identity.flowId,
    identity.diagnosticReportId,
  );
}

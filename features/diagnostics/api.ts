import { ApiError, apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";
import {
  diagnoseFlowPath,
  diagnosticReportsPath,
  latestDiagnosticPath,
} from "@/features/diagnostics/diagnostic-detail";

export { diagnoseFlowPath, diagnosticReportsPath, latestDiagnosticPath } from "@/features/diagnostics/diagnostic-detail";

export type DiagnosticReport = components["schemas"]["PersistedFlowDiagnosticReport"];
export type DiagnosticItem = components["schemas"]["FlowDiagnosticItem"];
export type DiagnosticEvidenceReference =
  components["schemas"]["DiagnosticEvidenceReference"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

type ApiRequester = <T>(
  path: string,
  options?: { method?: string },
) => Promise<T>;

export async function requestLatestDiagnostic(
  request: ApiRequester,
  projectId: string,
  flowId: string,
) {
  try {
    const response = await request<ApiResponse<DiagnosticReport>>(
      latestDiagnosticPath(projectId, flowId),
    );
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getLatestDiagnostic(projectId: string, flowId: string) {
  return requestLatestDiagnostic(apiRequest, projectId, flowId);
}

export async function diagnoseFlow(projectId: string, flowId: string) {
  const response = await apiRequest<ApiResponse<DiagnosticReport>>(
    diagnoseFlowPath(projectId, flowId),
    { method: "POST" },
  );
  return response.data;
}

export async function listDiagnosticReports(projectId: string, flowId: string) {
  const response = await apiRequest<ApiResponse<DiagnosticReport[]>>(
    diagnosticReportsPath(projectId, flowId),
  );
  return response.data;
}

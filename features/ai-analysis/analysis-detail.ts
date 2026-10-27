type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

type ApiRequester = <T>(
  path: string,
  options?: { method?: string },
) => Promise<T>;

export function aiAnalysisPath(
  internalProjectId: string,
  flowId: string,
  diagnosticReportId: string,
) {
  return `/ai/projects/${encodeURIComponent(internalProjectId)}/flows/${encodeURIComponent(flowId)}/reports/${encodeURIComponent(diagnosticReportId)}/analyze`;
}

export async function requestAIAnalysis<T>(
  request: ApiRequester,
  internalProjectId: string,
  flowId: string,
  diagnosticReportId: string,
) {
  const response = await request<ApiResponse<T>>(
    aiAnalysisPath(internalProjectId, flowId, diagnosticReportId),
    { method: "POST" },
  );
  return response.data;
}

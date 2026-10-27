export function latestDiagnosticPath(projectId: string, flowId: string) {
  return `/flow-diagnostics/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}/latest`;
}

export function diagnoseFlowPath(projectId: string, flowId: string) {
  return `/flow-diagnostics/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}`;
}

export function diagnosticReportsPath(
  projectId: string,
  flowId: string,
  limit = 100,
  offset = 0,
) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return `/flow-diagnostics/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}/reports?${query}`;
}

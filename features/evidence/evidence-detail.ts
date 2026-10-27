export function flowEvidencePath(projectId: string, flowId: string) {
  return `/runtime-evidence/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}/events`;
}

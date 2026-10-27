export function sourceLinkPath(projectId: string, flowId: string) {
  return `/source-linking/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}`;
}

export function sourceSnapshotPath(projectId: string, snapshotHash: string) {
  return `/source-intelligence/projects/${encodeURIComponent(projectId)}/snapshots/${encodeURIComponent(snapshotHash)}`;
}

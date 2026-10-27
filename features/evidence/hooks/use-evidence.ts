"use client";

import { useQuery } from "@tanstack/react-query";
import { listFlowEvidence } from "@/features/evidence/api";

export const evidenceKeys = {
  all: ["runtime-evidence"] as const,
  flow: (projectId: string, flowId: string) =>
    ["runtime-evidence", "project", projectId, "flow", flowId] as const,
};

export function useFlowEvidence(
  projectId: string,
  flowId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: evidenceKeys.flow(projectId, flowId),
    queryFn: () => listFlowEvidence(projectId, flowId),
    enabled: enabled && Boolean(projectId && flowId),
  });
}

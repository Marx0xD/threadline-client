"use client";

import { useQuery } from "@tanstack/react-query";
import { getSourceLink, getSourceSnapshot } from "@/features/source/api";

export const sourceKeys = {
  all: ["source"] as const,
  link: (projectId: string, flowId: string) =>
    ["source", "project", projectId, "flow", flowId, "link"] as const,
  snapshot: (projectId: string, snapshotHash: string) =>
    ["source", "project", projectId, "snapshot", snapshotHash] as const,
};

export function useSourceLink(
  projectId: string,
  flowId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: sourceKeys.link(projectId, flowId),
    queryFn: () => getSourceLink(projectId, flowId),
    enabled: enabled && Boolean(projectId && flowId),
  });
}

export function useSourceSnapshot(
  projectId: string,
  snapshotHash: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: sourceKeys.snapshot(projectId, snapshotHash),
    queryFn: () => getSourceSnapshot(projectId, snapshotHash),
    enabled: enabled && Boolean(projectId && snapshotHash),
  });
}

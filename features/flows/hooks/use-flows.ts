"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getProjectFlowCase,
  listProjectFlows,
  type FlowPage,
} from "@/features/flows/api";

export const flowKeys = {
  all: ["flows"] as const,
  project: (projectId: string) => ["flows", "project", projectId] as const,
  detail: (projectId: string, flowId: string) =>
    ["flows", "project", projectId, "detail", flowId] as const,
  list: (projectId: string, page: FlowPage) =>
    ["flows", "project", projectId, "list", page.limit, page.offset] as const,
};

export function useProjectFlows(projectId: string, page: FlowPage) {
  return useQuery({
    queryKey: flowKeys.list(projectId, page),
    queryFn: () => listProjectFlows(projectId, page),
    enabled: Boolean(projectId),
  });
}

export function useProjectFlow(projectId: string, flowId: string) {
  return useQuery({
    queryKey: flowKeys.detail(projectId, flowId),
    queryFn: () => getProjectFlowCase(projectId, flowId),
    enabled: Boolean(projectId && flowId),
  });
}

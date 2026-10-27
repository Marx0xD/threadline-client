"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  diagnoseFlow,
  getLatestDiagnostic,
  listDiagnosticReports,
} from "@/features/diagnostics/api";

export const diagnosticKeys = {
  all: ["diagnostics"] as const,
  latest: (projectId: string, flowId: string) =>
    ["diagnostics", "project", projectId, "flow", flowId, "latest"] as const,
  reports: (projectId: string, flowId: string) =>
    ["diagnostics", "project", projectId, "flow", flowId, "reports"] as const,
};

export function useLatestDiagnostic(
  projectId: string,
  flowId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: diagnosticKeys.latest(projectId, flowId),
    queryFn: () => getLatestDiagnostic(projectId, flowId),
    enabled: enabled && Boolean(projectId && flowId),
  });
}

export function useDiagnosticReports(
  projectId: string,
  flowId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: diagnosticKeys.reports(projectId, flowId),
    queryFn: () => listDiagnosticReports(projectId, flowId),
    enabled: enabled && Boolean(projectId && flowId),
  });
}

export function useRefreshDiagnostic(projectId: string, flowId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => diagnoseFlow(projectId, flowId),
    onSuccess: (report) => {
      queryClient.setQueryData(
        diagnosticKeys.latest(projectId, flowId),
        report,
      );
      void queryClient.invalidateQueries({
        queryKey: diagnosticKeys.reports(projectId, flowId),
      });
    },
  });
}

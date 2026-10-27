import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";
import { requestProjectFlowCase } from "@/features/flows/flow-detail";

export { projectFlowCasePath } from "@/features/flows/flow-detail";

export type FlowCase = components["schemas"]["ReconstructedFlowCaseResponse"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

export type FlowPage = {
  limit: number;
  offset: number;
};

export async function listProjectFlows(projectId: string, page: FlowPage) {
  const query = new URLSearchParams({
    limit: String(page.limit),
    offset: String(page.offset),
  });
  const response = await apiRequest<ApiResponse<FlowCase[]>>(
    `/flow-reconstruction/cases/projects/${encodeURIComponent(projectId)}?${query}`,
  );
  return response.data;
}

export async function getProjectFlowCase(projectId: string, flowId: string) {
  return requestProjectFlowCase(apiRequest, projectId, flowId);
}

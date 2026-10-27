import type { FlowCase } from "@/features/flows/api";

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

type ApiRequester = <T>(path: string) => Promise<T>;

export function projectFlowCasePath(projectId: string, flowId: string) {
  return `/flow-reconstruction/cases/projects/${encodeURIComponent(projectId)}/flows/${encodeURIComponent(flowId)}`;
}

export async function requestProjectFlowCase(
  request: ApiRequester,
  projectId: string,
  flowId: string,
) {
  const response = await request<ApiResponse<FlowCase>>(
    projectFlowCasePath(projectId, flowId),
  );
  return response.data;
}

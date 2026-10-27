import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";
import { flowEvidencePath } from "@/features/evidence/evidence-detail";

export { flowEvidencePath } from "@/features/evidence/evidence-detail";

export type RuntimeEvidenceItem = components["schemas"]["RuntimeEvidenceItem"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

export async function listFlowEvidence(projectId: string, flowId: string) {
  const response = await apiRequest<ApiResponse<RuntimeEvidenceItem[]>>(
    flowEvidencePath(projectId, flowId),
  );
  return response.data;
}

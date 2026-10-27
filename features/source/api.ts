import { ApiError, apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";
import {
  sourceLinkPath,
  sourceSnapshotPath,
} from "@/features/source/source-detail";

export { sourceLinkPath, sourceSnapshotPath } from "@/features/source/source-detail";

export type SourceLink = components["schemas"]["SourceLinkResponse"];
export type SourceSnapshot =
  components["schemas"]["app__features__source_intelligence__schemas__SourceSnapshotResponse"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

export async function getSourceLink(projectId: string, flowId: string) {
  try {
    const response = await apiRequest<ApiResponse<SourceLink>>(
      sourceLinkPath(projectId, flowId),
    );
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getSourceSnapshot(
  projectId: string,
  snapshotHash: string,
) {
  try {
    const response = await apiRequest<ApiResponse<SourceSnapshot>>(
      sourceSnapshotPath(projectId, snapshotHash),
    );
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

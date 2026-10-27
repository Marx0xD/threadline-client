import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";

export type Project = components["schemas"]["ProjectResponse"];
export type ProjectCreateRequest = components["schemas"]["ProjectCreateRequest"];
export type ProjectCreated = components["schemas"]["ProjectCreatedResponse"];
export type RotatedIngestionKey =
  components["schemas"]["RotateIngestionKeyServiceResult"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

export async function listProjects() {
  const response = await apiRequest<ApiResponse<Project[]>>("/threadline-projects/");
  return response.data;
}

export async function getProject(projectId: string) {
  const response = await apiRequest<ApiResponse<Project>>(
    `/threadline-projects/${encodeURIComponent(projectId)}`,
  );
  return response.data;
}

export async function createProject(payload: ProjectCreateRequest) {
  const response = await apiRequest<ApiResponse<ProjectCreated>>(
    "/threadline-projects/",
    { method: "POST", body: payload },
  );
  return response.data;
}

export async function rotateIngestionKey(projectId: string) {
  const response = await apiRequest<ApiResponse<RotatedIngestionKey>>(
    `/threadline-projects/${encodeURIComponent(projectId)}/ingestion-key/rotate`,
    { method: "POST" },
  );
  return response.data;
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createProject,
  getProject,
  listProjects,
  rotateIngestionKey,
  type ProjectCreateRequest,
} from "@/features/projects/api";

export const projectKeys = {
  all: ["projects"] as const,
  list: ["projects", "list"] as const,
  detail: (projectId: string) => ["projects", "detail", projectId] as const,
};

export function useProjects() {
  return useQuery({ queryKey: projectKeys.list, queryFn: listProjects });
}

export function useProject(projectId: string | null) {
  return useQuery({
    queryKey: projectKeys.detail(projectId ?? "none"),
    queryFn: () => getProject(projectId!),
    enabled: Boolean(projectId),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProjectCreateRequest) => createProject(payload),
    async onSuccess(result) {
      queryClient.setQueryData(projectKeys.detail(result.project.project_id), result.project);
      await queryClient.invalidateQueries({ queryKey: projectKeys.list });
    },
  });
}

export function useRotateIngestionKey(projectId: string) {
  return useMutation({ mutationFn: () => rotateIngestionKey(projectId) });
}

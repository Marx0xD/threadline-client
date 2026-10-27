import { apiRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/types/schema";

export type AuthenticatedUser = components["schemas"]["AuthenticatedUser"];
export type RegistrationRequest = components["schemas"]["RegistrationRequest"];
export type RegistrationResponse = components["schemas"]["RegistrationResponse"];

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string | null;
};

export async function getCurrentUser() {
  const response = await apiRequest<ApiResponse<AuthenticatedUser>>("/auth/me");
  return response.data;
}

export async function registerUser(payload: RegistrationRequest) {
  const response = await apiRequest<ApiResponse<RegistrationResponse>>(
    "/auth/register",
    { method: "POST", auth: false, body: payload },
  );
  return response.data;
}

export async function endSession(refreshToken: string) {
  return apiRequest<ApiResponse<{ logged_out: true }>>("/auth/logout", {
    method: "POST",
    body: { refresh_token: refreshToken },
  });
}

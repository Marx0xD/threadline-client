import type { FlowCase } from "@/features/flows/api";

type UnknownRecord = Record<string, unknown>;

export type InvestigationOperation = {
  key: string;
  operationId: string | null;
  parentOperationId: string | null;
  eventIds: string[];
  eventKinds: string[];
  eventCount: number | null;
  startedAt: string | null;
  completedAt: string | null;
  status: string | null;
  hasError: boolean;
  errorCount: number;
  children: InvestigationOperation[];
  raw: UnknownRecord;
};

export type InvestigationError = {
  eventId: string | null;
  eventKind: string | null;
  eventFamily: string | null;
  eventPhase: string | null;
  operationId: string | null;
  errorType: string | null;
  errorMessage: string | null;
  timestamp: string | null;
  raw: UnknownRecord;
};

export type InvestigationLoadError = {
  title: string;
  description: string;
  retryable: boolean;
};

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function normalizeOperation(
  value: UnknownRecord,
  path: string,
): InvestigationOperation {
  const operationId = stringValue(value.operation_id);
  const children = Array.isArray(value.children)
    ? value.children
        .filter(isRecord)
        .map((child, index) => normalizeOperation(child, `${path}.${index}`))
    : [];

  return {
    key: operationId ?? `unidentified-${path}`,
    operationId,
    parentOperationId: stringValue(value.parent_operation_id),
    eventIds: stringArray(value.event_ids),
    eventKinds: stringArray(value.event_kinds),
    eventCount: numberValue(value.event_count),
    startedAt: stringValue(value.started_at),
    completedAt: stringValue(value.completed_at),
    status: stringValue(value.status),
    hasError: value.has_error === true,
    errorCount: numberValue(value.error_count) ?? 0,
    children,
    raw: value,
  };
}

export function normalizeOperations(value: unknown): InvestigationOperation[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((operation, index) => normalizeOperation(operation, String(index)));
}

export function flattenOperations(
  operations: InvestigationOperation[],
): InvestigationOperation[] {
  return operations.flatMap((operation) => [
    operation,
    ...flattenOperations(operation.children),
  ]);
}

export function findOperationByKey(
  operations: InvestigationOperation[],
  key: string | null,
) {
  if (!key) return null;
  return flattenOperations(operations).find((operation) => operation.key === key) ?? null;
}

export function normalizeErrors(value: unknown): InvestigationError[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((error) => ({
    eventId: stringValue(error.event_id),
    eventKind: stringValue(error.event_kind),
    eventFamily: stringValue(error.event_family),
    eventPhase: stringValue(error.event_phase),
    operationId: stringValue(error.operation_id),
    errorType: stringValue(error.error_type),
    errorMessage: stringValue(error.error_message),
    timestamp: stringValue(error.timestamp),
    raw: error,
  }));
}

export function matchesFlowIdentity(
  flow: FlowCase,
  projectId: string,
  flowId: string,
) {
  return flow.project_id === projectId && flow.flow_id === flowId;
}

export function getInvestigationLoadError(error: unknown): InvestigationLoadError {
  const status =
    error && typeof error === "object" && "status" in error && typeof error.status === "number"
      ? error.status
      : null;
  if (status !== null) {
    if (status === 401) {
      return {
        title: "Your session has expired",
        description: "Sign in again to continue investigating this flow.",
        retryable: false,
      };
    }
    if ([403, 404].includes(status)) {
      return {
        title: "Flow unavailable",
        description:
          "No reconstructed case was found for this project and flow, or the signed-in account cannot access it.",
        retryable: false,
      };
    }
    if (status === 0) {
      return {
        title: "Threadline could not reach the API",
        description: "Check the backend connection and try loading the reconstruction again.",
        retryable: true,
      };
    }
  }

  return {
    title: "Flow reconstruction could not load",
    description: "The backend did not return this reconstructed flow. Try again in a moment.",
    retryable: true,
  };
}

import type { RuntimeEvidenceItem } from "@/features/evidence/api";

type UnknownRecord = Record<string, unknown>;

const sensitiveKey =
  /^(authorization|proxy-authorization|cookie|set-cookie|password|passwd|secret|token|access_token|refresh_token|api[-_]?key|client_secret)$/i;

export function findEvidenceEvent(
  events: RuntimeEvidenceItem[],
  referenceId: string | null,
) {
  if (!referenceId) return null;
  return (
    events.find(
      (event) => event.event_id === referenceId || event.id === referenceId,
    ) ?? null
  );
}

export function redactSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSensitiveData);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      sensitiveKey.test(key) ? "[redacted]" : redactSensitiveData(child),
    ]),
  );
}

export function resolveEvidencePath(value: unknown, path: string | null) {
  if (!path) return undefined;
  const normalized = path.replace(/\[(\d+)\]/g, ".$1");
  return normalized.split(".").reduce<unknown>((current, segment) => {
    if (Array.isArray(current)) {
      const index = Number(segment);
      return Number.isInteger(index) ? current[index] : undefined;
    }
    return isRecord(current) ? current[segment] : undefined;
  }, value);
}

export type DatabaseSummary = {
  telemetryPresent: boolean;
  queryCount: number | null;
  failedQueryCount: number | null;
  totalDurationMs: number | null;
  slowQueryCount: number | null;
  uniqueFingerprintCount: number | null;
  repeatedFingerprintCount: number | null;
  dbSystem: string | null;
  dbDriver: string | null;
  sourceEventId: string | null;
};

export function normalizeDatabaseSummary(value: unknown): DatabaseSummary {
  const database = isRecord(value) ? value : {};
  return {
    telemetryPresent: database.telemetry_present === true,
    queryCount: numberValue(database.query_count),
    failedQueryCount: numberValue(database.failed_query_count),
    totalDurationMs: numberValue(database.duration_ms),
    slowQueryCount: numberValue(database.slow_query_count),
    uniqueFingerprintCount: numberValue(database.unique_fingerprint_count),
    repeatedFingerprintCount: numberValue(database.repeated_fingerprint_count),
    dbSystem: stringValue(database.db_system),
    dbDriver: stringValue(database.db_driver),
    sourceEventId: stringValue(database.source_event_id),
  };
}

export function getQueryFingerprintIds(event: RuntimeEvidenceItem) {
  const db = isRecord(event.indexed_fields.db) ? event.indexed_fields.db : null;
  if (!db || !Array.isArray(db.top_query_fingerprint_ids)) return [];
  return db.top_query_fingerprint_ids.filter(
    (item): item is string => typeof item === "string" && item.length > 0,
  );
}

export function hasDatabaseTelemetry(event: RuntimeEvidenceItem) {
  return Boolean(
    event.db_system ||
      event.db_driver ||
      event.db_query_count !== null && event.db_query_count !== undefined ||
      event.db_total_duration_ms !== null && event.db_total_duration_ms !== undefined,
  );
}

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

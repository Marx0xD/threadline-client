import test from "node:test";
import assert from "node:assert/strict";
import {
  diagnoseFlowPath,
  diagnosticReportsPath,
  latestDiagnosticPath,
} from "../features/diagnostics/diagnostic-detail.ts";
import {
  diagnosticReportMatchesFlow,
  evidenceReferenceLabel,
  sortDiagnosticItems,
} from "../features/diagnostics/diagnostic-model.ts";
import { flowEvidencePath } from "../features/evidence/evidence-detail.ts";
import {
  findEvidenceEvent,
  getQueryFingerprintIds,
  hasDatabaseTelemetry,
  normalizeDatabaseSummary,
  redactSensitiveData,
  resolveEvidencePath,
} from "../features/evidence/evidence-model.ts";
import {
  sourceLinkPath,
  sourceSnapshotPath,
} from "../features/source/source-detail.ts";
import {
  findSnapshotFile,
  formatSourceRange,
} from "../features/source/source-model.ts";
import { getInvestigationSectionError } from "../features/flows/investigation-section-error.ts";
import {
  aiAnalysisPath,
  requestAIAnalysis,
} from "../features/ai-analysis/analysis-detail.ts";
import {
  formatAIConfidence,
  getAIAnalysisError,
  normalizeAIAnalysis,
  resolveAIReference,
} from "../features/ai-analysis/analysis-model.ts";

test("deep investigation paths preserve public project, flow, and snapshot identities", () => {
  assert.equal(
    latestDiagnosticPath("project/a", "flow b"),
    "/flow-diagnostics/projects/project%2Fa/flows/flow%20b/latest",
  );
  assert.equal(
    diagnoseFlowPath("project/a", "flow b"),
    "/flow-diagnostics/projects/project%2Fa/flows/flow%20b",
  );
  assert.equal(
    diagnosticReportsPath("project/a", "flow b"),
    "/flow-diagnostics/projects/project%2Fa/flows/flow%20b/reports?limit=100&offset=0",
  );
  assert.equal(
    flowEvidencePath("project/a", "flow b"),
    "/runtime-evidence/projects/project%2Fa/flows/flow%20b/events",
  );
  assert.equal(
    sourceLinkPath("project/a", "flow b"),
    "/source-linking/projects/project%2Fa/flows/flow%20b",
  );
  assert.equal(
    sourceSnapshotPath("project/a", "hash/value"),
    "/source-intelligence/projects/project%2Fa/snapshots/hash%2Fvalue",
  );
});

test("diagnostic items are severity-prioritized and reports must match case and flow", () => {
  const items = [
    { item_id: "info", severity: "info" },
    { item_id: "critical", severity: "critical" },
    { item_id: "warning", severity: "warning" },
  ];
  assert.deepEqual(
    sortDiagnosticItems(items).map((item) => item.item_id),
    ["critical", "warning", "info"],
  );
  assert.equal(
    diagnosticReportMatchesFlow(
      { flow_id: "flow-1", reconstructed_flow_case_id: "case-1", reconstruction_version: 2, evidence_hash: "hash-1" },
      { reconstructedCaseId: "case-1", flowId: "flow-1", reconstructionVersion: 2, evidenceHash: "hash-1" },
    ),
    true,
  );
  assert.equal(
    diagnosticReportMatchesFlow(
      { flow_id: "flow-1", reconstructed_flow_case_id: "case-other", reconstruction_version: 2, evidence_hash: "hash-1" },
      { reconstructedCaseId: "case-1", flowId: "flow-1", reconstructionVersion: 2, evidenceHash: "hash-1" },
    ),
    false,
  );
  assert.equal(
    diagnosticReportMatchesFlow(
      { flow_id: "flow-1", reconstructed_flow_case_id: "case-1", reconstruction_version: 1, evidence_hash: "stale" },
      { reconstructedCaseId: "case-1", flowId: "flow-1", reconstructionVersion: 2, evidenceHash: "hash-1" },
    ),
    false,
  );
  assert.equal(
    evidenceReferenceLabel({ evidence_type: "database_insight", record_id: "event-1" }),
    "Open database evidence",
  );
});

test("runtime evidence selection uses backend event identifiers and resolves evidence paths", () => {
  const events = [
    { id: "uuid-1", event_id: "sdk-event-1", raw_event: { database: { insights: [{ message: "slow" }] } } },
  ];
  assert.equal(findEvidenceEvent(events, "sdk-event-1")?.id, "uuid-1");
  assert.equal(findEvidenceEvent(events, "uuid-1")?.event_id, "sdk-event-1");
  assert.equal(findEvidenceEvent(events, "missing"), null);
  assert.deepEqual(
    resolveEvidencePath(events[0], "raw_event.database.insights[0]"),
    { message: "slow" },
  );
  assert.equal(resolveEvidencePath(events[0], "raw_event.database.insights[8]"), undefined);
});

test("structured runtime payloads redact credential-bearing keys recursively", () => {
  assert.deepEqual(
    redactSensitiveData({
      headers: { authorization: "Bearer secret", accept: "application/json" },
      nested: [{ api_key: "private", value: 3 }],
    }),
    {
      headers: { authorization: "[redacted]", accept: "application/json" },
      nested: [{ api_key: "[redacted]", value: 3 }],
    },
  );
});

test("database telemetry preserves missing values and uses returned fingerprint IDs", () => {
  assert.deepEqual(normalizeDatabaseSummary(undefined), {
    telemetryPresent: false,
    queryCount: null,
    failedQueryCount: null,
    totalDurationMs: null,
    slowQueryCount: null,
    uniqueFingerprintCount: null,
    repeatedFingerprintCount: null,
    dbSystem: null,
    dbDriver: null,
    sourceEventId: null,
  });
  assert.deepEqual(
    normalizeDatabaseSummary({
      telemetry_present: true,
      query_count: 9,
      failed_query_count: 1,
      duration_ms: 42,
      slow_query_count: 2,
      unique_fingerprint_count: 4,
      repeated_fingerprint_count: 3,
      db_system: "postgresql",
      source_event_id: "event-db",
    }),
    {
      telemetryPresent: true,
      queryCount: 9,
      failedQueryCount: 1,
      totalDurationMs: 42,
      slowQueryCount: 2,
      uniqueFingerprintCount: 4,
      repeatedFingerprintCount: 3,
      dbSystem: "postgresql",
      dbDriver: null,
      sourceEventId: "event-db",
    },
  );
  const event = {
    indexed_fields: { db: { top_query_fingerprint_ids: ["fp-1", null, "fp-2"] } },
    db_query_count: 4,
  };
  assert.deepEqual(getQueryFingerprintIds(event), ["fp-1", "fp-2"]);
  assert.equal(hasDatabaseTelemetry(event), true);
});

test("source metadata resolves only exact snapshot file IDs and formats available ranges", () => {
  const snapshot = {
    source_files: [
      { id: "file-1", relative_path: "app/routes.py" },
    ],
  };
  assert.equal(findSnapshotFile(snapshot, "file-1")?.relative_path, "app/routes.py");
  assert.equal(findSnapshotFile(snapshot, "file-missing"), null);
  assert.equal(findSnapshotFile(null, "file-1"), null);
  assert.equal(formatSourceRange(12, 18), "Lines 12–18");
  assert.equal(formatSourceRange(12, 12), "Line 12");
  assert.equal(formatSourceRange(null, null), "Line unavailable");
});

test("deep investigation errors distinguish forbidden, network, and missing data", () => {
  assert.deepEqual(getInvestigationSectionError({ status: 403 }, "runtime evidence"), {
    title: "Runtime evidence unavailable",
    description: "The signed-in account does not have permission to view runtime evidence for this project.",
    retryable: false,
  });
  assert.equal(getInvestigationSectionError({ status: 0 }, "source context").retryable, true);
  assert.equal(getInvestigationSectionError({ status: 404 }, "database telemetry").retryable, false);
});

test("AI analysis uses the internal project UUID, flow ID, and persisted report ID", async () => {
  assert.equal(
    aiAnalysisPath("internal/project", "flow b", "report c"),
    "/ai/projects/internal%2Fproject/flows/flow%20b/reports/report%20c/analyze",
  );

  let callCount = 0;
  let requestedPath = "";
  let requestedMethod = "";
  assert.equal(callCount, 0, "creating the request helper must not trigger AI analysis");

  const analysis = await requestAIAnalysis(
    async (path, options) => {
      callCount += 1;
      requestedPath = path;
      requestedMethod = options?.method ?? "GET";
      return { success: true, data: { summary: "Structured result" } };
    },
    "7f15a7bf-9dc1-4e20-976e-94f75d4f91d9",
    "flow-42",
    "a8066c1c-12ab-44dc-8872-f98c3c51c932",
  );

  assert.equal(callCount, 1);
  assert.equal(
    requestedPath,
    "/ai/projects/7f15a7bf-9dc1-4e20-976e-94f75d4f91d9/flows/flow-42/reports/a8066c1c-12ab-44dc-8872-f98c3c51c932/analyze",
  );
  assert.equal(requestedMethod, "POST");
  assert.equal(analysis.summary, "Structured result");
});

test("AI response sections preserve supported fields and tolerate omitted arrays", () => {
  assert.deepEqual(normalizeAIAnalysis({ summary: "Only a summary" }), {
    summary: "Only a summary",
    keyFindings: [],
    hypotheses: [],
    uncertainties: [],
    nextInvestigations: [],
  });

  const normalized = normalizeAIAnalysis({
    summary: "Failure is isolated to the database operation.",
    key_findings: [{ statement: "One query failed", evidence_refs: ["event-db"], diagnostic_refs: ["finding-db"] }],
    hypotheses: [{ statement: "Connection pressure", reasoning: "Failures overlap database work.", evidence_refs: ["event-db"], confidence: 0.734 }],
    uncertainties: [{ statement: "Pool state is unknown", missing_evidence: ["pool metrics"] }],
    next_investigations: [{ action: "Inspect pool saturation", reason: "The current evidence does not contain pool state.", evidence_refs: ["event-db"] }],
  });

  assert.equal(normalized.keyFindings[0].diagnostic_refs[0], "finding-db");
  assert.equal(normalized.hypotheses[0].reasoning, "Failures overlap database work.");
  assert.equal(normalized.uncertainties[0].missing_evidence[0], "pool metrics");
  assert.equal(normalized.nextInvestigations[0].action, "Inspect pool saturation");
  assert.equal(formatAIConfidence(0.734), "AI-estimated confidence 73%");
});

test("AI references navigate only when they exactly match report findings or evidence", () => {
  const report = {
    items: [
      {
        item_id: "finding-db",
        evidence_references: [
          { evidence_type: "runtime_event", record_id: "event-db" },
          { evidence_type: "operation", record_id: "operation-db" },
        ],
      },
    ],
  };

  assert.deepEqual(resolveAIReference("finding-db", report), {
    kind: "diagnostic",
    itemId: "finding-db",
  });
  assert.deepEqual(resolveAIReference("event-db", report), {
    kind: "evidence",
    reference: { evidence_type: "runtime_event", record_id: "event-db" },
  });
  assert.equal(resolveAIReference("guessed-reference", report), null);
});

test("AI errors distinguish stale reports, invalid provider responses, and retries", () => {
  assert.deepEqual(getAIAnalysisError({ status: 409 }), {
    title: "Diagnostic report no longer matches this flow",
    description: "Return to Findings, refresh diagnostics, and analyze the new persisted report.",
    retryable: false,
  });
  assert.equal(getAIAnalysisError({ status: 502 }).retryable, true);
  assert.equal(getAIAnalysisError({ status: 404 }).retryable, false);
  assert.equal(getAIAnalysisError({ status: 0 }).retryable, true);
});

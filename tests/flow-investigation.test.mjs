import test from "node:test";
import assert from "node:assert/strict";
import {
  projectFlowCasePath,
  requestProjectFlowCase,
} from "../features/flows/flow-detail.ts";
import {
  findOperationByKey,
  flattenOperations,
  getInvestigationLoadError,
  matchesFlowIdentity,
  normalizeErrors,
  normalizeOperations,
} from "../features/flows/investigation-model.ts";
test("flow detail loading uses the public project ID and execution flow ID", async () => {
  let requestedPath = "";
  const result = await requestProjectFlowCase(async (path) => {
    requestedPath = path;
    return {
      success: true,
      data: { id: "case-uuid", project_id: "project/a", flow_id: "flow b" },
    };
  }, "project/a", "flow b");

  assert.equal(
    requestedPath,
    "/flow-reconstruction/cases/projects/project%2Fa/flows/flow%20b",
  );
  assert.equal(result.id, "case-uuid");
});

test("flow detail path keeps project and flow identities distinct", () => {
  assert.equal(
    projectFlowCasePath("project_123", "flow_456"),
    "/flow-reconstruction/cases/projects/project_123/flows/flow_456",
  );
  assert.equal(
    matchesFlowIdentity(
      { project_id: "project_123", flow_id: "flow_456" },
      "project_123",
      "flow_456",
    ),
    true,
  );
  assert.equal(
    matchesFlowIdentity(
      { project_id: "project_123", flow_id: "flow_other" },
      "project_123",
      "flow_456",
    ),
    false,
  );
});

test("nested reconstructed operations can be selected without flattening away hierarchy", () => {
  const operations = normalizeOperations([
    {
      operation_id: "root",
      event_ids: ["event-1"],
      event_kinds: ["request.started"],
      event_count: 1,
      children: [
        {
          operation_id: "child",
          parent_operation_id: "root",
          status: "failed",
          has_error: true,
          error_count: 1,
          children: [],
        },
      ],
    },
  ]);

  assert.equal(operations[0].children[0].parentOperationId, "root");
  assert.deepEqual(
    flattenOperations(operations).map((operation) => operation.operationId),
    ["root", "child"],
  );
  assert.equal(findOperationByKey(operations, "child")?.hasError, true);
  assert.equal(findOperationByKey(operations, "missing"), null);
});

test("missing or incomplete reconstruction sections produce safe empty states", () => {
  assert.deepEqual(normalizeOperations(undefined), []);
  assert.deepEqual(normalizeErrors({}), []);

  const [operation] = normalizeOperations([{ status: null, children: "invalid" }]);
  assert.equal(operation.operationId, null);
  assert.equal(operation.eventCount, null);
  assert.deepEqual(operation.children, []);
});

test("investigation errors distinguish inaccessible and retryable failures", () => {
  assert.deepEqual(getInvestigationLoadError({ status: 404 }), {
    title: "Flow unavailable",
    description:
      "No reconstructed case was found for this project and flow, or the signed-in account cannot access it.",
    retryable: false,
  });
  assert.equal(
    getInvestigationLoadError({ status: 0 }).retryable,
    true,
  );
});

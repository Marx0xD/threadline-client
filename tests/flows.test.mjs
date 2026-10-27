import test from "node:test";
import assert from "node:assert/strict";
import {
  filterAndSortFlows,
  flowInvestigationHref,
  formatDuration,
  isFailedFlow,
} from "../features/flows/flow-list.ts";

function flow(overrides = {}) {
  return {
    id: "case-1",
    flow_id: "flow-1",
    terminal_state: "completed",
    has_error: false,
    http_method: "GET",
    http_route: "/health",
    http_status_code: 200,
    service_name: "api",
    environment: "test",
    started_at: "2026-01-01T10:00:00Z",
    created_at: "2026-01-01T10:00:01Z",
    duration_ms: 12,
    ...overrides,
  };
}

test("flow failure state comes from reconstructed evidence, not the HTTP status", () => {
  assert.equal(isFailedFlow(flow({ http_status_code: 503 })), false);
  assert.equal(isFailedFlow(flow({ has_error: true, http_status_code: 200 })), true);
  assert.equal(isFailedFlow(flow({ terminal_state: "failed" })), true);
});

test("flow filtering and sorting operate only on the supplied page", () => {
  const values = [
    flow({ id: "1", flow_id: "slow", http_route: "/orders", duration_ms: 900 }),
    flow({ id: "2", flow_id: "failed", http_route: "/payments", has_error: true, duration_ms: 40 }),
  ];

  assert.deepEqual(
    filterAndSortFlows(values, "pay", "failed", "longest").map((item) => item.flow_id),
    ["failed"],
  );
  assert.deepEqual(
    filterAndSortFlows(values, "", "all", "longest").map((item) => item.flow_id),
    ["slow", "failed"],
  );
  assert.deepEqual(
    filterAndSortFlows(values, "", "all", "newest").map((item) => item.flow_id),
    ["slow", "failed"],
  );
});

test("flow links encode project and flow identifiers", () => {
  assert.equal(
    flowInvestigationHref("project/a", "flow b"),
    "/projects/project%2Fa/flows/flow%20b",
  );
});

test("flow duration formatting preserves missing data", () => {
  assert.equal(formatDuration(null), "Unavailable");
  assert.equal(formatDuration(842), "842 ms");
  assert.equal(formatDuration(1_250), "1.25 s");
});

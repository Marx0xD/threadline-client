import assert from "node:assert/strict";
import test from "node:test";
import { formatDateTime, pluralize } from "../lib/format.ts";
import { projectSelectionQuery } from "../features/projects/project-url.ts";

test("project selection preserves other bookmarkable query state", () => {
  assert.equal(
    projectSelectionQuery("filter=failed&selected=old", "proj_checkout"),
    "filter=failed&selected=proj_checkout",
  );
});

test("project selection safely encodes the public project ID", () => {
  assert.equal(
    projectSelectionQuery("", "project with spaces"),
    "selected=project+with+spaces",
  );
});

test("format helpers preserve invalid backend timestamps and pluralize labels", () => {
  assert.equal(formatDateTime("not-a-date"), "not-a-date");
  assert.equal(pluralize(1, "project"), "1 project");
  assert.equal(pluralize(2, "project"), "2 projects");
});

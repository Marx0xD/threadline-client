import type { SourceSnapshot } from "@/features/source/api";

export function findSnapshotFile(
  snapshot: SourceSnapshot | null | undefined,
  sourceFileId: string | null,
) {
  if (!snapshot || !sourceFileId) return null;
  return snapshot.source_files.find((file) => file.id === sourceFileId) ?? null;
}

export function formatSourceRange(startLine: number | null, endLine: number | null) {
  if (startLine === null) return "Line unavailable";
  if (endLine === null || endLine === startLine) return `Line ${startLine}`;
  return `Lines ${startLine}–${endLine}`;
}

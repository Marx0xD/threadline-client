export function projectSelectionQuery(currentQuery: string, projectId: string) {
  const params = new URLSearchParams(currentQuery);
  params.set("selected", projectId);
  return params.toString();
}

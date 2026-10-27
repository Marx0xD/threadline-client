import type { Metadata } from "next";
import { Suspense } from "react";
import {
  FlowInvestigation,
  FlowInvestigationSkeleton,
} from "@/features/flows/components/flow-investigation";

export const metadata: Metadata = { title: "Flow investigation" };

type FlowRouteParams = Promise<{
  projectId: string;
  flowId: string;
}>;

export default function FlowPage({ params }: { params: FlowRouteParams }) {
  return (
    <Suspense fallback={<FlowInvestigationSkeleton />}>
      <FlowRoute params={params} />
    </Suspense>
  );
}

async function FlowRoute({ params }: { params: FlowRouteParams }) {
  const { projectId, flowId } = await params;
  return (
    <FlowInvestigation
      key={`${projectId}:${flowId}`}
      projectId={projectId}
      flowId={flowId}
    />
  );
}

"use client";

import { KeyRound, RefreshCw, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRotateIngestionKey } from "@/features/projects/hooks/use-projects";
import { ApiError } from "@/lib/api/client";

export function RotateKeyDialog({
  projectId,
  projectName,
  onRotated,
}: {
  projectId: string;
  projectName: string;
  onRotated: (secret: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rotate = useRotateIngestionKey(projectId);

  const handleRotate = async () => {
    try {
      const result = await rotate.mutateAsync();
      onRotated(result.ingestion_key);
      setOpen(false);
      rotate.reset();
    } catch {
      // Mutation state renders the backend error.
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen && !rotate.isPending) rotate.reset();
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <RefreshCw data-icon="inline-start" /> Rotate ingestion key
      </DialogTrigger>
      <DialogContent className="modal-shadow gap-0 rounded-2xl border border-border p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold tracking-[-0.02em]">
            <KeyRound className="size-5 text-primary" /> Rotate ingestion key
          </DialogTitle>
          <DialogDescription className="leading-6">
            Replace the active credential for <span className="font-medium text-foreground">{projectName}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-6">
          <div className="flex gap-3 rounded-xl border border-[#fde68a] bg-warning-soft p-4 text-sm leading-6 text-[#78350f]">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" />
            <p>
              The current key is revoked immediately. Update every service using it before sending more runtime evidence.
            </p>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            The replacement secret appears once after rotation. Threadline cannot recover it later.
          </p>
          {rotate.error ? (
            <p role="alert" className="mt-4 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm text-destructive">
              {rotate.error instanceof ApiError
                ? rotate.error.message
                : "The ingestion key could not be rotated. Try again."}
            </p>
          ) : null}
        </div>
        <DialogFooter className="border-t border-border px-6 py-4">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Keep current key
          </Button>
          <Button type="button" variant="destructive" onClick={() => void handleRotate()} disabled={rotate.isPending}>
            {rotate.isPending ? "Rotating…" : "Rotate and replace"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

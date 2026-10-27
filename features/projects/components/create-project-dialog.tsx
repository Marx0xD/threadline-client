"use client";

import { FormEvent, useState } from "react";
import { Plus } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { useCreateProject } from "@/features/projects/hooks/use-projects";
import type { ProjectCreated } from "@/features/projects/api";
import { ApiError } from "@/lib/api/client";

export function CreateProjectDialog({
  onCreated,
  triggerLabel = "New project",
}: {
  onCreated: (result: ProjectCreated) => void;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const create = useCreateProject();

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen && !create.isPending) {
      setName("");
      create.reset();
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const projectName = name.trim();
    if (!projectName) return;
    try {
      const result = await create.mutateAsync({ project_name: projectName });
      onCreated(result);
      setOpen(false);
      setName("");
      create.reset();
    } catch {
      // Mutation state renders the server error in the dialog.
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>
        <Plus data-icon="inline-start" /> {triggerLabel}
      </DialogTrigger>
      <DialogContent className="modal-shadow gap-0 rounded-2xl border border-border p-0 sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader className="border-b border-border px-6 py-5">
            <DialogTitle className="text-xl font-semibold tracking-[-0.02em]">
              Create a project
            </DialogTitle>
            <DialogDescription className="leading-6">
              Projects isolate runtime evidence and ingestion credentials for one service or system context.
            </DialogDescription>
          </DialogHeader>
          <div className="px-6 py-6">
            <label className="block text-sm font-medium" htmlFor="project-name">
              Project name
            </label>
            <Input
              id="project-name"
              className="mt-2 font-mono"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="checkout-service"
              maxLength={120}
              autoFocus
              required
            />
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Threadline will assign a separate public project identifier.
            </p>
            {create.error ? (
              <p role="alert" className="mt-4 rounded-lg bg-destructive-soft px-3 py-2.5 text-sm text-destructive">
                {create.error instanceof ApiError
                  ? create.error.message
                  : "The project could not be created. Try again."}
              </p>
            ) : null}
          </div>
          <DialogFooter className="border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim() || create.isPending}>
              {create.isPending ? "Creating…" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

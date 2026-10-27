"use client";

import { Check, Clipboard, Eye, EyeOff, KeyRound, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function OneTimeSecret({
  secret,
  projectName,
  onDismiss,
}: {
  secret: string;
  projectName: string;
  onDismiss: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed", {
        description: "Select the value and copy it manually.",
      });
    }
  };

  const envSnippet = [
    `THREADLINE_SERVICE_NAME=${projectName}`,
    "THREADLINE_ENVIRONMENT=production",
    "THREADLINE_SIDECAR_URL=<your-sidecar-url>",
    `THREADLINE_PROJECT_KEY=${revealed ? secret : "<copy-key-above>"}`,
  ].join("\n");

  return (
    <div className="rounded-xl border border-[#fde68a] bg-warning-soft p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-white text-warning">
            <ShieldAlert className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">Save this ingestion key now</h3>
              <Badge className="border-[#fde68a] bg-white text-warning" variant="outline">
                One-time reveal
              </Badge>
            </div>
            <p className="mt-1 max-w-[65ch] text-sm leading-6 text-[#78350f]">
              Threadline will not return this secret again. Store it in your secrets manager before leaving this page.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex min-w-0 items-center gap-2 rounded-lg border border-[#fde68a] bg-white p-2">
        <KeyRound className="ml-1 size-4 shrink-0 text-warning" />
        <code className="min-w-0 flex-1 overflow-x-auto px-1 py-1 font-mono text-sm whitespace-nowrap">
          {revealed ? secret : "••••••••••••••••••••••••••••••••"}
        </code>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={() => setRevealed((value) => !value)}
          aria-label={revealed ? "Hide ingestion key" : "Reveal ingestion key"}
        >
          {revealed ? <EyeOff /> : <Eye />}
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          onClick={() => void copy(secret, "Ingestion key")}
          aria-label="Copy ingestion key"
        >
          {copied ? <Check /> : <Clipboard />}
        </Button>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#78350f]">Python SDK quickstart</span>
          <button
            type="button"
            className="rounded text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/20"
            onClick={() => void copy(`pip install threadline-sdk\n\n${envSnippet}`, "Quickstart")}
          >
            Copy quickstart
          </button>
        </div>
        <pre className="overflow-x-auto rounded-lg bg-[#1c1917] p-4 font-mono text-xs leading-6 text-[#f9efe8]">
          <code>{`pip install threadline-sdk\n\n${envSnippet}`}</code>
        </pre>
      </div>

      <div className="mt-4 flex justify-end">
        <Button type="button" variant="outline" onClick={onDismiss}>
          <Check data-icon="inline-start" /> I saved this key
        </Button>
      </div>
    </div>
  );
}

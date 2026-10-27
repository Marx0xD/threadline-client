import { LoaderCircle, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FullPageStatus({
  title,
  description,
  variant = "loading",
  onRetry,
}: {
  title: string;
  description: string;
  variant?: "loading" | "error";
  onRetry?: () => void;
}) {
  const Icon = variant === "loading" ? LoaderCircle : TriangleAlert;
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6">
      <div className="max-w-sm text-center">
        <span className="mx-auto mb-5 grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Icon className={variant === "loading" ? "animate-spin" : ""} />
        </span>
        <h1 className="text-xl font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        {onRetry ? (
          <Button className="mt-5" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    </main>
  );
}

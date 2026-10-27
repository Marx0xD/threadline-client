"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import { registerUser } from "@/features/auth/api";
import { AuthPanel } from "@/features/auth/components/auth-panel";

const registrationSchema = z.object({
  first_name: z.string().trim().min(1, "Enter your first name.").max(100),
  last_name: z.string().trim().min(1, "Enter your last name.").max(100),
  username: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters.")
    .max(64)
    .regex(/^[A-Za-z0-9._-]+$/, "Use letters, numbers, dots, dashes, or underscores."),
  email: z.email("Enter a valid work email."),
});

type RegistrationValues = z.infer<typeof registrationSchema>;

export function RegistrationForm() {
  const router = useRouter();
  const form = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { first_name: "", last_name: "", username: "", email: "" },
  });
  const registration = useMutation({ mutationFn: registerUser });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await registration.mutateAsync(values);
      router.push(
        `/activation-pending?username=${encodeURIComponent(result.username)}`,
      );
    } catch {
      // Mutation state renders the backend error below the form.
    }
  });

  return (
    <AuthPanel>
      <h1 className="text-2xl font-semibold tracking-[-0.025em]">Create your account</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        We’ll create your Threadline identity, then send activation instructions to your email.
      </p>

      <form className="mt-7 space-y-5" onSubmit={onSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            errorId="first-name-error"
            error={form.formState.errors.first_name?.message}
          >
            <Input
              autoComplete="given-name"
              aria-invalid={Boolean(form.formState.errors.first_name)}
              aria-describedby={form.formState.errors.first_name ? "first-name-error" : undefined}
              {...form.register("first_name")}
            />
          </Field>
          <Field
            label="Last name"
            errorId="last-name-error"
            error={form.formState.errors.last_name?.message}
          >
            <Input
              autoComplete="family-name"
              aria-invalid={Boolean(form.formState.errors.last_name)}
              aria-describedby={form.formState.errors.last_name ? "last-name-error" : undefined}
              {...form.register("last_name")}
            />
          </Field>
        </div>
        <Field
          label="Username"
          errorId="username-error"
          error={form.formState.errors.username?.message}
        >
          <Input
            className="font-mono"
            autoComplete="username"
            placeholder="alex.dev"
            aria-invalid={Boolean(form.formState.errors.username)}
            aria-describedby={form.formState.errors.username ? "username-error" : undefined}
            {...form.register("username")}
          />
        </Field>
        <Field
          label="Work email"
          errorId="email-error"
          error={form.formState.errors.email?.message}
        >
          <Input
            type="email"
            autoComplete="email"
            placeholder="alex@company.dev"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={form.formState.errors.email ? "email-error" : undefined}
            {...form.register("email")}
          />
        </Field>

        {registration.error ? (
          <div role="alert" className="rounded-lg bg-destructive-soft px-3 py-2.5 text-sm leading-5 text-destructive">
            {registration.error instanceof ApiError
              ? registration.error.message
              : "Registration could not be completed. Try again."}
          </div>
        ) : null}

        <Button className="h-11 w-full" disabled={registration.isPending}>
          {registration.isPending ? "Creating account…" : "Create account"}
          {!registration.isPending ? <ArrowRight data-icon="inline-end" /> : null}
        </Button>
      </form>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link href="/login" className="rounded font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/20">
          Sign in
        </Link>
      </div>
    </AuthPanel>
  );
}

function Field({
  label,
  errorId,
  error,
  children,
}: {
  label: string;
  errorId: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium">
      <span>{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? (
        <span id={errorId} className="mt-1.5 block text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </label>
  );
}

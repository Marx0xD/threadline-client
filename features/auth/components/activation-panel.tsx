import Link from "next/link";
import { ArrowRight, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthPanel } from "@/features/auth/components/auth-panel";

export function ActivationPanel({ username }: { username?: string }) {
  return (
    <AuthPanel>
      <span className="mb-6 grid size-12 place-items-center rounded-xl bg-secondary text-primary">
        <MailCheck className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold tracking-[-0.025em]">Check your email to activate</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {username ? (
          <>The account <span className="font-mono text-foreground">{username}</span> is ready for activation.</>
        ) : (
          <>Your Threadline account is ready for activation.</>
        )}{" "}
        Follow the secure link in the email before signing in.
      </p>
      <div className="mt-6 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
        If the message is delayed, check spam or ask your administrator to verify the Keycloak email configuration.
      </div>
      <Button className="mt-7 h-11 w-full" render={<Link href="/login" />}>
        Return to sign in <ArrowRight data-icon="inline-end" />
      </Button>
    </AuthPanel>
  );
}

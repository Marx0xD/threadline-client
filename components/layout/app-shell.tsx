"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderKanban, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/providers/auth-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const username = user?.username ?? "Account";
  const initial = username.slice(0, 1).toUpperCase();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[90rem] items-center px-4 sm:px-6 lg:px-8">
          <Link
            href="/projects"
            className="mr-8 text-xl font-semibold tracking-[-0.025em] text-primary focus-visible:ring-3 focus-visible:ring-ring/15"
          >
            Threadline
          </Link>
          <nav aria-label="Primary navigation" className="flex items-center">
            <Link
              href="/projects"
              aria-current={pathname.startsWith("/projects") ? "page" : undefined}
              className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground"
            >
              <FolderKanban className="size-4" />
              Projects
            </Link>
          </nav>
          <div className="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-10 gap-2 px-2 sm:px-3"
                    aria-label={`Open account menu for ${username}`}
                  />
                }
              >
                <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {initial}
                </span>
                <span className="hidden max-w-40 truncate sm:block">{username}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-xl border border-border shadow-[0_4px_20px_-2px_rgb(28_25_23/0.08)]">
                <DropdownMenuLabel className="flex items-center gap-2.5">
                  <UserRound className="size-4" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-foreground">{username}</span>
                    {user?.email ? <span className="block truncate text-xs">{user.email}</span> : null}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void logout()}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col">{children}</div>

      <footer className="border-t border-border/70 bg-[#fcf2eb]">
        <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Threadline · Runtime diagnostics</span>
          <span className="technical">Evidence first. Detail on demand.</span>
        </div>
      </footer>
    </div>
  );
}

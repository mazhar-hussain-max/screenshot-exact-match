import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { AlertCircle, BadgeCheck, Clock3, Loader2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatFee } from "@/lib/currency";
import { useAppState } from "./app-state";

export const fieldClass =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-50";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("mx-auto w-full max-w-6xl px-4 py-10 sm:px-6", className)}>{children}</main>;
}

export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-8 max-w-2xl">
      <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-base text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function Fee({ usd, className }: { usd: number; className?: string }) {
  const { currency } = useAppState();
  return <span className={className}>{formatFee(usd, currency)}</span>;
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-verified px-2.5 py-1 text-xs font-semibold text-verified-foreground">
      <BadgeCheck className="size-3.5" aria-hidden="true" /> Verified (demo)
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-pending px-2.5 py-1 text-xs font-semibold text-pending-foreground">
      <Clock3 className="size-3.5" aria-hidden="true" /> Pending Verification
    </span>
  );
}

/** Photo placeholder: the doctor's initials. */
export function DoctorAvatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const initials = name
    .replace(/^(Dr\.?|Ms\.?|Mr\.?|Mrs\.?)\s+/i, "")
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      role="img"
      aria-label={`Photo placeholder for ${name}`}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-sky to-secondary font-display font-bold text-primary",
        size === "lg" ? "size-28 text-3xl" : "size-14 text-lg",
      )}
    >
      {initials}
    </div>
  );
}

/** Shows a time in the visitor's own time zone once the page is interactive. */
export function SlotTime({ iso, part = "both" }: { iso: string; part?: "both" | "date" | "time" }) {
  const [local, setLocal] = useState(false);
  useEffect(() => setLocal(true), []);
  const date = new Date(iso);
  const zone = local ? {} : { timeZone: "UTC" };
  const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", ...zone }).format(date);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZoneName: "short", ...zone }).format(date);
  return <time dateTime={iso}>{part === "date" ? day : part === "time" ? time : `${day}, ${time}`}</time>;
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-8 text-muted-foreground">
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
      <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function RoutePending() {
  return (
    <Page>
      <LoadingState />
    </Page>
  );
}

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <Page>
      <EmptyState
        title="We couldn't load this page"
        text="Something went wrong while loading the data. Please try again."
        action={
          <Button
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
        }
      />
    </Page>
  );
}

export function DoctorNotFound() {
  return (
    <Page>
      <EmptyState
        title="Doctor not found"
        text="This profile doesn't exist or is no longer available."
        action={
          <Button asChild>
            <Link to="/doctors">Browse doctors</Link>
          </Button>
        }
      />
    </Page>
  );
}

export function RouteNotFound() {
  return (
    <Page>
      <EmptyState
        title="Page not found"
        text="The page you're looking for doesn't exist."
        action={
          <Button asChild>
            <Link to="/">Go home</Link>
          </Button>
        }
      />
    </Page>
  );
}

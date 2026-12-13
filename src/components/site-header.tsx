import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Currency } from "@/lib/currency";
import { useAppState } from "./app-state";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <path d="M12 44c0-11 9-20 20-20s20 9 20 20" fill="none" className="stroke-primary-foreground" strokeWidth="5" strokeLinecap="round" />
        <path d="M32 14v16M24 22h16" className="stroke-sky" strokeWidth="5" strokeLinecap="round" />
        <path d="M12 48h40" className="stroke-primary-foreground" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-foreground">
        MedBridge <span className="text-primary">Global</span>
      </span>
    </span>
  );
}

const NAV = [
  { to: "/doctors", label: "Browse doctors" },
  { to: "/match", label: "Smart Match" },
  { to: "/join", label: "Join as doctor" },
  { to: "/dashboard", label: "Doctor dashboard" },
] as const;

function CurrencyToggle() {
  const { currency, setCurrency } = useAppState();
  const options: { value: Currency; label: string }[] = [
    { value: "USD", label: "$ USD" },
    { value: "PKR", label: "Rs PKR" },
  ];
  return (
    <div role="group" aria-label="Currency" className="flex shrink-0 rounded-full border border-border bg-secondary p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={currency === option.value}
          onClick={() => setCurrency(option.value)}
          className={cn(
            "cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            currency === option.value
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const linkClass =
    "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" aria-label="MedBridge Global home" className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className={linkClass} activeProps={{ className: "bg-secondary text-foreground" }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <CurrencyToggle />
          <button
            type="button"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border text-foreground lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-border bg-background px-4 py-3 lg:hidden">
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={cn(linkClass, "block")}
                  activeProps={{ className: "bg-secondary text-foreground" }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-secondary/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:px-6">
        <Logo />
        <p role="note" className="max-w-3xl text-sm font-medium text-foreground">
          Demo only. Fictional doctors. Not for emergencies. Please do not enter real medical information.
        </p>
        <p className="text-xs text-muted-foreground">No real payments, video calls or prescriptions happen on this site.</p>
      </div>
    </footer>
  );
}

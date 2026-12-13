import { Link } from "@tanstack/react-router";
import { Globe2, Languages } from "lucide-react";
import type { ReactNode } from "react";
import type { Doctor } from "@/lib/queries";
import { DoctorAvatar, Fee, VerifiedBadge } from "./ui-bits";

export function DoctorCard({ doctor, children }: { doctor: Doctor; children?: ReactNode }) {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-card transition-shadow hover:shadow-card-hover">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4">
        <DoctorAvatar name={doctor.name} />
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold text-foreground">
            <Link to="/doctors/$doctorId" params={{ doctorId: doctor.id }} className="rounded hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">
              {doctor.name}
            </Link>
          </h3>
          <p className="text-sm font-medium text-primary">{doctor.specialty}</p>
          <div className="mt-2">
            <VerifiedBadge verified={doctor.verified} />
          </div>
        </div>
      </div>
      {doctor.focus && <p className="mt-4 text-sm text-muted-foreground">{doctor.focus}</p>}
      <dl className="mt-4 space-y-1.5 text-sm text-foreground">
        <div className="flex items-center gap-2">
          <Globe2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Country</dt>
          <dd>{doctor.country} · {doctor.years_experience} yrs experience</dd>
        </div>
        <div className="flex items-center gap-2">
          <Languages className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <dt className="sr-only">Languages</dt>
          <dd>{doctor.languages.join(", ")}</dd>
        </div>
      </dl>
      {children}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4 [margin-block-start:1.25rem]">
        <p className="text-sm text-muted-foreground">
          <Fee usd={doctor.fee_usd} className="font-display text-xl font-bold text-foreground" /> / session
        </p>
        <Link
          to="/doctors/$doctorId"
          params={{ doctorId: doctor.id }}
          aria-label={`View profile of ${doctor.name}`}
          className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          View profile
        </Link>
      </div>
    </article>
  );
}

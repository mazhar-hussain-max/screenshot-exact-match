import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BriefcaseMedical, Globe2, Languages } from "lucide-react";
import { DoctorAvatar, DoctorNotFound, EmptyState, Fee, Page, RouteError, RoutePending, SlotTime, VerifiedBadge } from "@/components/ui-bits";
import { doctorQuery } from "@/lib/queries";

export const Route = createFileRoute("/doctors/$doctorId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(doctorQuery(params.doctorId)),
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.doctor.name}, ${loaderData.doctor.specialty} — MedBridge Global` : "Doctor profile — MedBridge Global";
    const description = loaderData
      ? `${loaderData.doctor.name} is a fictional demo ${loaderData.doctor.specialty.toLowerCase()} in ${loaderData.doctor.country}. See languages, fee and open time slots.`
      : "Doctor profile on MedBridge Global.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: DoctorProfile,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: DoctorNotFound,
});

function DoctorProfile() {
  const { doctorId } = Route.useParams();
  const { data } = useSuspenseQuery(doctorQuery(doctorId));
  const { doctor, slots } = data;
  const open = slots.filter((slot) => !slot.is_booked);

  return (
    <Page>
      <Link to="/doctors" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> All doctors
      </Link>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <DoctorAvatar name={doctor.name} size="lg" />
            <div className="min-w-0">
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">{doctor.name}</h1>
              <p className="mt-1 text-base font-medium text-primary">{doctor.specialty}</p>
              <div className="mt-3">
                <VerifiedBadge verified={doctor.verified} />
              </div>
            </div>
          </div>
          {doctor.focus && <p className="mt-6 text-sm font-medium text-foreground">Focus: {doctor.focus}</p>}
          <h2 className="mt-6 font-display text-lg font-semibold text-foreground">About</h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed text-muted-foreground">{doctor.bio}</p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-secondary p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <BriefcaseMedical className="size-4" aria-hidden="true" /> Experience
              </dt>
              <dd className="mt-1 text-base font-semibold text-foreground">{doctor.years_experience} years</dd>
            </div>
            <div className="rounded-2xl bg-secondary p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Languages className="size-4" aria-hidden="true" /> Languages
              </dt>
              <dd className="mt-1 text-base font-semibold text-foreground">{doctor.languages.join(", ")}</dd>
            </div>
            <div className="rounded-2xl bg-secondary p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Globe2 className="size-4" aria-hidden="true" /> Country
              </dt>
              <dd className="mt-1 text-base font-semibold text-foreground">{doctor.country}</dd>
            </div>
          </dl>
        </section>

        <aside className="h-fit rounded-3xl border border-border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">Fee per session</p>
          <p className="font-display text-3xl font-bold text-foreground">
            <Fee usd={doctor.fee_usd} />
          </p>
          <h2 className="mt-6 font-display text-lg font-semibold text-foreground">Available time slots</h2>
          <p className="mt-1 text-xs text-muted-foreground">Shown in your local time.</p>
          {open.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No open slots" text="All of this doctor's time slots are booked right now." />
            </div>
          ) : (
            <ul className="mt-4 flex max-h-96 flex-col gap-2 overflow-y-auto pr-1">
              {open.map((slot) => (
                <li key={slot.id}>
                  <Link
                    to="/book/$doctorId"
                    params={{ doctorId: doctor.id }}
                    search={{ slot: slot.id }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <SlotTime iso={slot.starts_at} />
                    <span className="shrink-0 text-xs font-semibold text-primary">Book</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/book/$doctorId"
            params={{ doctorId: doctor.id }}
            className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Book a consultation
          </Link>
        </aside>
      </div>
    </Page>
  );
}

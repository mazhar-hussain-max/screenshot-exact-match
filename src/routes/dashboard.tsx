import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Mail } from "lucide-react";
import { EmptyState, ErrorNote, fieldClass, LoadingState, Page, PageTitle, RouteError, RouteNotFound, RoutePending, SlotTime } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { doctorBookingsQuery, doctorsQuery } from "@/lib/queries";

const DESCRIPTION = "Demo doctor dashboard: choose a doctor to see upcoming bookings and the patient summary for each.";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { doctor?: string } => {
    const doctor = search["doctor"];
    return typeof doctor === "string" && doctor ? { doctor } : {};
  },
  head: () => ({
    meta: [
      { title: "Doctor dashboard (demo) — MedBridge Global" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Doctor dashboard (demo) — MedBridge Global" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(doctorsQuery),
  component: Dashboard,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Dashboard() {
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const doctor = doctors.find((item) => item.id === search.doctor);
  const sorted = [...doctors].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Page className="max-w-4xl">
      <PageTitle
        title="Doctor dashboard (demo)"
        intro="Choose a demo doctor to see their upcoming bookings. There is no login in this demo."
      />
      <label className="flex max-w-md flex-col gap-1.5 text-sm font-medium text-foreground">
        Demo doctor
        <select
          value={doctor?.id ?? ""}
          onChange={(event) =>
            void navigate({ to: ".", search: event.target.value ? { doctor: event.target.value } : {}, replace: true })
          }
          className={fieldClass}
        >
          <option value="">Choose a doctor</option>
          {sorted.map((item) => (
            <option key={item.id} value={item.id}>{item.name} — {item.specialty}</option>
          ))}
        </select>
      </label>

      <div className="mt-8">
        {doctor ? (
          <Bookings doctorId={doctor.id} doctorName={doctor.name} />
        ) : (
          <EmptyState title="No doctor selected" text="Pick a doctor above to see their upcoming bookings and patient summaries." />
        )}
      </div>
    </Page>
  );
}

function Bookings({ doctorId, doctorName }: { doctorId: string; doctorName: string }) {
  const bookings = useQuery(doctorBookingsQuery(doctorId));

  if (bookings.isPending) return <LoadingState label="Loading bookings..." />;
  if (bookings.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorNote>We couldn't load the bookings for {doctorName}.</ErrorNote>
        <Button variant="outline" onClick={() => void bookings.refetch()}>Try again</Button>
      </div>
    );
  }
  if (bookings.data.length === 0) {
    return <EmptyState title="No upcoming bookings" text={`${doctorName} has no upcoming bookings yet. Book a slot to see it appear here.`} />;
  }

  return (
    <section aria-labelledby="bookings-heading">
      <h2 id="bookings-heading" className="font-display text-xl font-semibold text-foreground">
        Upcoming bookings for {doctorName} ({bookings.data.length})
      </h2>
      <ul className="mt-4 flex flex-col gap-4">
        {bookings.data.map((booking) => (
          <li key={booking.id} className="rounded-3xl border border-border bg-card p-5 shadow-card">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="truncate font-display text-lg font-semibold text-foreground">{booking.patientName}</h3>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{booking.patientEmail}</span>
                </p>
              </div>
              <p className="flex shrink-0 items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-foreground">
                <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                <SlotTime iso={booking.startsAt} />
              </p>
            </div>
            <div className="mt-4 rounded-2xl bg-accent p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">AI patient summary</h4>
              <p className="mt-1 text-sm text-foreground">
                {booking.patientSummary ?? "No summary was shared. This patient booked without using Smart Match."}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LifeBuoy, PhoneCall, Users } from "lucide-react";
import { useAppState } from "@/components/app-state";
import { DoctorCard } from "@/components/doctor-card";
import { EmptyState, LoadingState, Page, PageTitle, RouteError, RouteNotFound, RoutePending } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { doctorsQuery } from "@/lib/queries";

export const Route = createFileRoute("/match/results")({
  head: () => ({
    meta: [
      { title: "Your matches — MedBridge Global" },
      { name: "description", content: "Your Smart Match results: up to three suggested doctors and your patient summary." },
      { property: "og:title", content: "Your matches — MedBridge Global" },
      { property: "og:description", content: "Your Smart Match results: up to three suggested doctors and your patient summary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(doctorsQuery),
  component: MatchResults,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const startAgain = (
  <Button asChild>
    <Link to="/match">Go to Smart Match</Link>
  </Button>
);

function MatchResults() {
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const { match, ready } = useAppState();

  if (!ready) {
    return (
      <Page>
        <LoadingState label="Loading your matches..." />
      </Page>
    );
  }

  if (!match) {
    return (
      <Page>
        <EmptyState title="No matches yet" text="Fill in the Smart Match form to see suggested doctors here." action={startAgain} />
      </Page>
    );
  }

  if (match.kind === "crisis") {
    return (
      <Page className="max-w-3xl">
        <section role="alert" className="rounded-3xl border-2 border-destructive/40 bg-destructive/5 p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Please get help right now</h1>
          <p className="mt-3 text-base text-foreground">
            What you wrote suggests you may be in danger or need urgent care. MedBridge Global provides scheduled,
            non-emergency consultations only, so we are not showing any doctors.
          </p>
          <ul className="mt-6 space-y-4 text-base text-foreground">
            <li className="flex gap-3">
              <PhoneCall className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              <span><strong>Contact your local emergency services now</strong>, or go to the nearest emergency room.</span>
            </li>
            <li className="flex gap-3">
              <LifeBuoy className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              <span><strong>Call a crisis line now.</strong> A trained person will listen and help you stay safe.</span>
            </li>
            <li className="flex gap-3">
              <Users className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              <span><strong>Reach a trusted person</strong> — a family member, friend or neighbour — and tell them how you feel. Try not to be alone.</span>
            </li>
          </ul>
        </section>
      </Page>
    );
  }

  const matched = match.matches.flatMap((item) => {
    const doctor = doctors.find((candidate) => candidate.id === item.doctorId);
    return doctor ? [{ doctor, reason: item.reason }] : [];
  });

  return (
    <Page>
      <PageTitle title="Your top matches" intro="Suggestions only. They are not a diagnosis or medical advice." />
      <section aria-labelledby="summary-heading" className="mb-8 rounded-3xl border border-border bg-secondary p-6">
        <h2 id="summary-heading" className="font-display text-lg font-semibold text-foreground">Your patient summary</h2>
        <p className="mt-2 text-base text-foreground">{match.summary}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          This summary is shared with the doctor you book from this page.
          {match.source === "fallback" && " It was put together from your form answers because the AI assistant was not available."}
        </p>
      </section>

      {matched.length === 0 ? (
        <EmptyState
          title="No doctors fit these choices"
          text="Try a higher budget, another language or a different type of doctor."
          action={startAgain}
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {matched.map(({ doctor, reason }) => (
            <li key={doctor.id}>
              <DoctorCard doctor={doctor}>
                <div className="mt-4 rounded-2xl bg-accent p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-accent-foreground">Why this doctor</h3>
                  <p className="mt-1 text-sm text-foreground">{reason}</p>
                </div>
                <Link
                  to="/book/$doctorId"
                  params={{ doctorId: doctor.id }}
                  aria-label={`Book ${doctor.name}`}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-full border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                >
                  Book this doctor
                </Link>
              </DoctorCard>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8">
        <Button asChild variant="outline"><Link to="/match">Start a new match</Link></Button>
      </div>
    </Page>
  );
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, MessageCircleHeart, Search, Sparkles, Stethoscope } from "lucide-react";
import heroAsset from "@/assets/medbridge-hero.jpg.asset.json";
import { DoctorCard } from "@/components/doctor-card";
import { EmptyState, RouteError, RouteNotFound, RoutePending } from "@/components/ui-bits";
import { SPECIALTIES, SPECIALTY_INFO } from "@/lib/catalog";
import { Globe2, ShieldCheck, Clock3, Languages } from "lucide-react";
import { doctorsQuery } from "@/lib/queries";

const DESCRIPTION =
  "Find and book online talk-based consultations and medical second opinions with doctors and therapists worldwide.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MedBridge Global — Find the right doctor, anywhere in the world" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "MedBridge Global — Find the right doctor, anywhere in the world" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(doctorsQuery),
  component: Index,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const STEPS = [
  {
    icon: Search,
    title: "Tell us what you need",
    text: "Browse doctors yourself, or describe your concern and let Smart Match suggest up to three specialists.",
  },
  {
    icon: Stethoscope,
    title: "Compare and choose",
    text: "See each doctor's specialty, languages, experience and fee before you decide.",
  },
  {
    icon: CalendarCheck,
    title: "Book a time that suits you",
    text: "Pick an open slot, add your name and email, review and confirm.",
  },
];

const STATS = [
  { icon: Globe2, label: "190+ Countries" },
  { icon: ShieldCheck, label: "Verified Specialists" },
  { icon: Languages, label: "Multilingual Care" },
  { icon: Clock3, label: "24/7 Online Consultations" },
];

const primaryLink =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const secondaryLink =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-background px-7 text-base font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function Index() {
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const featured = doctors.filter((doctor) => doctor.verified).slice(0, 3);

  return (
    <main>
      <section className="bg-linear-to-b from-secondary to-background">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-primary shadow-xs">
              <MessageCircleHeart className="size-4" aria-hidden="true" /> Talk-based consultations for adults 18+
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
              Find the right doctor, anywhere in the world
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Therapy-style support and medical second opinions with doctors and therapists worldwide, in the language
              you're most comfortable with.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/match" className={primaryLink}>
                <Sparkles className="size-5" aria-hidden="true" /> Find my doctor
              </Link>
              <Link to="/doctors" className={secondaryLink}>
                Browse all doctors
              </Link>
            </div>
          </div>
          <img
            src={heroAsset.url}
            alt="Illustration of a doctor on a video call, with a world map behind the laptop"
            width={1472}
            height={1104}
            fetchPriority="high"
            className="w-full rounded-3xl border border-border shadow-card"
          />
        </div>
      </section>

      <section aria-label="Why MedBridge Global" className="border-y border-border bg-background">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
          {STATS.map((stat) => (
            <li key={stat.label} className="flex items-center justify-center gap-2.5 text-sm font-semibold text-foreground">
              <stat.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {stat.label}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 id="how-heading" className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-3xl border border-border bg-card p-6 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-primary">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">Step {index + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="specialties-heading" className="bg-secondary/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="specialties-heading" className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Specialties
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPECIALTIES.map((specialty) => (
              <li key={specialty}>
                <Link
                  to="/doctors"
                  search={{ specialty }}
                  className="group flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-card transition-shadow hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <h3 className="font-display text-lg font-semibold text-foreground">{SPECIALTY_INFO[specialty].label}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{SPECIALTY_INFO[specialty].blurb}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                    See doctors <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="featured-heading" className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Featured doctors
          </h2>
          <Link to="/doctors" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            View all doctors <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-8">
          {featured.length === 0 ? (
            <EmptyState title="No doctors yet" text="Featured doctors will appear here once profiles are added." />
          ) : (
            <ul className="grid gap-5 md:grid-cols-3">
              {featured.map((doctor) => (
                <li key={doctor.id}>
                  <DoctorCard doctor={doctor} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="for-doctors-heading" className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="rounded-3xl bg-primary px-6 py-10 text-primary-foreground sm:px-10">
          <h2 id="for-doctors-heading" className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            For doctors
          </h2>
          <p className="mt-3 max-w-2xl text-base text-primary-foreground/85">
            Reach patients beyond your city. Create a profile in a minute, get a week of bookable time slots, and read a
            short patient summary before each conversation.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/join"
              className="inline-flex h-12 items-center justify-center rounded-full bg-background px-7 text-base font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
            >
              Join as a doctor
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex h-12 items-center justify-center rounded-full border border-primary-foreground/40 px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
            >
              Doctor Portal
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { useAppState } from "@/components/app-state";
import { EmptyState, fieldClass, Page, PageTitle, RouteError, RouteNotFound, RoutePending } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { BUDGETS_USD, NO_BUDGET_LIMIT, SPECIALTIES } from "@/lib/catalog";
import { formatFee } from "@/lib/currency";
import { doctorsQuery } from "@/lib/queries";

type Filters = { q?: string; specialty?: string; country?: string; language?: string; maxFee?: number };
type FilterPatch = { [K in keyof Filters]?: Filters[K] | undefined };

function cleanFilters(input: FilterPatch): Filters {
  const next: Filters = {};
  if (input.q) next.q = input.q;
  if (input.specialty) next.specialty = input.specialty;
  if (input.country) next.country = input.country;
  if (input.language) next.language = input.language;
  if (input.maxFee && input.maxFee > 0) next.maxFee = input.maxFee;
  return next;
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.slice(0, 80) : undefined);

const DESCRIPTION =
  "Browse fictional demo psychiatrists, psychologists, therapists and second-opinion specialists by specialty, country, language and fee.";

export const Route = createFileRoute("/doctors/")({
  validateSearch: (search: Record<string, unknown>): Filters =>
    cleanFilters({
      q: text(search["q"]),
      specialty: text(search["specialty"]),
      country: text(search["country"]),
      language: text(search["language"]),
      maxFee: Number(search["maxFee"]) || undefined,
    }),
  head: () => ({
    meta: [
      { title: "Browse doctors — MedBridge Global" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Browse doctors — MedBridge Global" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(doctorsQuery),
  component: BrowseDoctors,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function BrowseDoctors() {
  const { data: doctors } = useSuspenseQuery(doctorsQuery);
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const { currency } = useAppState();

  const update = (patch: FilterPatch) =>
    void navigate({ to: ".", search: cleanFilters({ ...filters, ...patch }), replace: true });

  const countries = [...new Set(doctors.map((doctor) => doctor.country))].sort();
  const languages = [...new Set(doctors.flatMap((doctor) => doctor.languages))].sort();
  const query = (filters.q ?? "").trim().toLowerCase();

  const results = doctors.filter((doctor) => {
    if (filters.specialty && doctor.specialty !== filters.specialty) return false;
    if (filters.country && doctor.country !== filters.country) return false;
    if (filters.language && !doctor.languages.includes(filters.language)) return false;
    if (filters.maxFee && doctor.fee_usd > filters.maxFee) return false;
    if (query) {
      const haystack = `${doctor.name} ${doctor.specialty} ${doctor.focus} ${doctor.country} ${doctor.bio}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
  const hasFilters = Object.keys(filters).length > 0;

  return (
    <Page>
      <PageTitle title="Browse doctors" intro="All profiles are fictional and for demonstration only." />
      <form
        role="search"
        aria-label="Filter doctors"
        onSubmit={(event) => event.preventDefault()}
        className="grid gap-4 rounded-3xl border border-border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-5"
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground sm:col-span-2 lg:col-span-1">
          Search
          <span className="relative">
            <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={filters.q ?? ""}
              onChange={(event) => update({ q: event.target.value })}
              placeholder="Name or topic"
              className={`${fieldClass} pl-9`}
            />
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Specialty
          <select value={filters.specialty ?? ""} onChange={(event) => update({ specialty: event.target.value })} className={fieldClass}>
            <option value="">All specialties</option>
            {SPECIALTIES.map((specialty) => (
              <option key={specialty} value={specialty}>{specialty}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Country
          <select value={filters.country ?? ""} onChange={(event) => update({ country: event.target.value })} className={fieldClass}>
            <option value="">All countries</option>
            {countries.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Language
          <select value={filters.language ?? ""} onChange={(event) => update({ language: event.target.value })} className={fieldClass}>
            <option value="">All languages</option>
            {languages.map((language) => (
              <option key={language} value={language}>{language}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Fee per session
          <select
            value={filters.maxFee ?? ""}
            onChange={(event) => update({ maxFee: Number(event.target.value) || undefined })}
            className={fieldClass}
          >
            <option value="">Any fee</option>
            {BUDGETS_USD.filter((budget) => budget < NO_BUDGET_LIMIT).map((budget) => (
              <option key={budget} value={budget}>Up to {formatFee(budget, currency)}</option>
            ))}
          </select>
        </label>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {results.length} {results.length === 1 ? "doctor" : "doctors"} found
        </p>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
            Clear filters
          </Button>
        )}
      </div>

      <div className="mt-4">
        {results.length === 0 ? (
          <EmptyState
            title="No doctors match these filters"
            text="Try removing a filter or searching for something broader."
          />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {results.map((doctor) => (
              <li key={doctor.id}>
                <DoctorCard doctor={doctor} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  );
}

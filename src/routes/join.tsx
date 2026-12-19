import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ErrorNote, fieldClass, Page, PageTitle } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { COUNTRIES, LANGUAGES, SPECIALTIES, type Specialty } from "@/lib/catalog";
import { createDoctor } from "@/lib/medbridge.functions";

const DESCRIPTION =
  "Create a doctor profile on MedBridge Global. It appears in Browse Doctors straight away as Pending Verification.";

export const Route = createFileRoute("/join")({
  head: () => ({
    meta: [
      { title: "Join as a doctor — MedBridge Global" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Join as a doctor — MedBridge Global" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: JoinAsDoctor,
});

function JoinAsDoctor() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useServerFn(createDoctor);
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState<Specialty>(SPECIALTIES[0]);
  const [focus, setFocus] = useState("");
  const [country, setCountry] = useState<string>(COUNTRIES[0]);
  const [languages, setLanguages] = useState<string[]>(["English"]);
  const [fee, setFee] = useState("50");
  const [years, setYears] = useState("5");
  const [bio, setBio] = useState("");
  const [languageQuery, setLanguageQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const filteredLanguages = useMemo(() => {
    const query = languageQuery.trim().toLowerCase();
    return LANGUAGES.filter((language) => language.toLowerCase().includes(query));
  }, [languageQuery]);

  const mutation = useMutation({
    mutationFn: () =>
      create({
        data: {
          name: name.trim(),
          specialty,
          focus: focus.trim(),
          country,
          languages,
          feeUsd: Math.round(Number(fee)),
          yearsExperience: Math.round(Number(years)),
          bio: bio.trim(),
        },
      }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setError("We couldn't save your profile. Please try again.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["doctors"] });
      void navigate({ to: "/doctors/$doctorId", params: { doctorId: result.id } });
    },
    onError: () => setError("We couldn't save your profile. Please check the form and try again."),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (languages.length === 0) {
      setError("Please choose at least one language.");
      return;
    }
    mutation.mutate();
  };

  const toggleLanguage = (language: string, checked: boolean) =>
    setLanguages((current) => {
      if (checked && current.length >= 12) return current;
      return checked ? [...current, language] : current.filter((item) => item !== language);
    });

  const label = "flex flex-col gap-1.5 text-sm font-medium text-foreground";

  return (
    <Page className="max-w-3xl">
      <PageTitle
        title="Join as a doctor"
        intro="Create your profile. It appears in Browse Doctors straight away with a Pending Verification badge and a week of bookable time slots."
      />
      <form onSubmit={submit} className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>
            Full name
            <input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Dr. Jane Example" className={fieldClass} />
          </label>
          <label className={label}>
            Specialty
            <select value={specialty} onChange={(event) => setSpecialty(event.target.value as Specialty)} className={fieldClass}>
              {SPECIALTIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className={label}>
            Country
            <select value={country} onChange={(event) => setCountry(event.target.value)} className={fieldClass}>
              {COUNTRIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className={label}>
            Years of experience
            <input required type="number" min={0} max={70} step={1} value={years} onChange={(event) => setYears(event.target.value)} className={fieldClass} />
          </label>
          <label className={label}>
            Fee per session (USD)
            <input required type="number" min={1} max={1000} step={1} value={fee} onChange={(event) => setFee(event.target.value)} className={fieldClass} />
          </label>
          <label className={label}>
            Focus areas
            <input maxLength={160} value={focus} onChange={(event) => setFocus(event.target.value)} placeholder="e.g. Stress, sleep, family conflict" className={fieldClass} />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-foreground">Languages you speak</legend>
          {languages.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {languages.map((language) => (
                <li key={language}>
                  <button
                    type="button"
                    onClick={() => toggleLanguage(language, false)}
                    aria-label={`Remove ${language}`}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {language}
                    <X className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={languageQuery}
              onChange={(event) => setLanguageQuery(event.target.value)}
              placeholder="Search languages..."
              aria-label="Search languages"
              className={`${fieldClass} pl-9`}
            />
          </div>
          <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-border bg-background p-2">
            <ul className="flex flex-wrap gap-2">
              {filteredLanguages.map((language) => {
                const selected = languages.includes(language);
                return (
                  <li key={language}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm transition-colors has-[:checked]:border-primary has-[:checked]:bg-accent">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(event) => toggleLanguage(language, event.target.checked)}
                        className="size-4 accent-primary"
                      />
                      {language}
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Choose up to 12 languages.</p>
        </fieldset>

        <label className={label}>
          Short bio
          <textarea required minLength={10} maxLength={1200} rows={5} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="How you work and who you usually help." className={`${fieldClass} h-auto py-3`} />
        </label>

        {error && <ErrorNote>{error}</ErrorNote>}

        <Button type="submit" size="lg" disabled={mutation.isPending} className="h-12 rounded-full text-base">
          {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {mutation.isPending ? "Creating profile..." : "Create my profile"}
        </Button>
      </form>
    </Page>
  );
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ErrorNote, fieldClass, Page, PageTitle } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { COUNTRIES, LANGUAGES, SPECIALTIES, type Specialty } from "@/lib/catalog";
import { PKR_PER_USD } from "@/lib/currency";
import { createDoctor } from "@/lib/medbridge.functions";

const DESCRIPTION = "Create a demo doctor profile on MedBridge Global. It appears in Browse Doctors straight away as Pending Verification.";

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
  const [error, setError] = useState<string | null>(null);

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
    setLanguages((current) => (checked ? [...current, language] : current.filter((item) => item !== language)));

  const label = "flex flex-col gap-1.5 text-sm font-medium text-foreground";

  return (
    <Page className="max-w-3xl">
      <PageTitle
        title="Join as a doctor"
        intro="Create a demo profile. It appears in Browse Doctors straight away with a Pending Verification badge and a week of bookable time slots."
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
            <input required type="number" min={1} max={1000} step={1} value={fee} onChange={(event) => setFee(event.target.value)} aria-describedby="fee-hint" className={fieldClass} />
            <span id="fee-hint" className="text-xs font-normal text-muted-foreground">
              About Rs {(Math.max(0, Math.round(Number(fee) || 0)) * PKR_PER_USD).toLocaleString("en-US")} at 1 USD = {PKR_PER_USD} PKR.
            </span>
          </label>
          <label className={label}>
            Focus areas
            <input maxLength={160} value={focus} onChange={(event) => setFocus(event.target.value)} placeholder="e.g. Stress, sleep, family conflict" className={fieldClass} />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-foreground">Languages</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {LANGUAGES.map((language) => (
              <label key={language} className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-foreground">
                <input type="checkbox" checked={languages.includes(language)} onChange={(event) => toggleLanguage(language, event.target.checked)} className="size-4 accent-primary" />
                {language}
              </label>
            ))}
          </div>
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

import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAppState } from "@/components/app-state";
import { ErrorNote, fieldClass, Page, PageTitle } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { BUDGETS_USD, LANGUAGES, NO_BUDGET_LIMIT, SPECIALTIES, type Specialty } from "@/lib/catalog";
import { formatFee } from "@/lib/currency";
import { doctorsQuery } from "@/lib/queries";

const DESCRIPTION =
  "Describe your concern and get up to three suggested doctors that fit your language and budget.";

export const Route = createFileRoute("/match/")({
  head: () => ({
    meta: [
      { title: "Smart Match — MedBridge Global" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Smart Match — MedBridge Global" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SmartMatch,
});

function SmartMatch() {
  const navigate = useNavigate();
  const { setMatch } = useAppState();
  const { data: doctors = [] } = useQuery(doctorsQuery);
  const [concern, setConcern] = useState("");
  const [specialty, setSpecialty] = useState<Specialty | "">("");
  const [language, setLanguage] = useState<string>("");
  const [budgetUsd, setBudgetUsd] = useState<number>(NO_BUDGET_LIMIT);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!adult || !consent) return;
    setLoading(true);

    const text = concern.trim();
    const lower = text.toLowerCase();
    const isEmergency = /(suicide|kill myself|self-harm|end my life|hurt myself|chest pain|heart attack)/i.test(lower);

    setTimeout(() => {
      if (isEmergency) {
        setMatch({
          emergency: true,
          summary: "",
          matches: [],
        } as any);
        setLoading(false);
        void navigate({ to: "/match/results" });
        return;
      }

      let inferredSpecialty: Specialty | "" = specialty;
      if (!inferredSpecialty) {
        if (/(stress|anxiety|sleep|depress|sad|panic|overwhelm|therapy|mental|mood)/i.test(lower)) {
          inferredSpecialty = "Psychiatrist";
        } else if (/(skin|rash|acne|hair)/i.test(lower)) {
          inferredSpecialty = "Dermatologist";
        } else {
          inferredSpecialty = "Second Opinion";
        }
      }

      const filtered = doctors
        .filter((doc: any) => (budgetUsd >= NO_BUDGET_LIMIT ? true : doc.feeUsd <= budgetUsd))
        .filter((doc: any) => (!language ? true : doc.languages?.includes(language)))
        .sort((a: any, b: any) => {
          const aMatch = a.specialty === inferredSpecialty ? 1 : 0;
          const bMatch = b.specialty === inferredSpecialty ? 1 : 0;
          return bMatch - aMatch;
        })
        .slice(0, 3);

      const pool = filtered.length > 0 ? filtered : doctors.slice(0, 3);
      const summary = `Patient (18+) is seeking an online talk-based consultation regarding: "${text.slice(0, 180)}${text.length > 180 ? "..." : ""}". They are looking for supportive guidance and specialist perspective within their preferred session parameters.`;

      setMatch({
        emergency: false,
        summary,
        matches: pool.map((doc: any) => ({
          doctorId: doc.id,
          doctor: doc,
          reason: `Recommended for ${doc.specialty.toLowerCase()} consultations${language ? ` in ${language}` : ""} with ${doc.experienceYears}+ years of clinical experience.`,
        })),
      } as any);

      setLoading(false);
      void navigate({ to: "/match/results" });
    }, 600);
  };

  return (
    <Page className="max-w-3xl">
      <PageTitle
        title="Smart Match"
        intro="Tell us in a few sentences what you'd like to talk about. We'll suggest up to three doctors. This tool never diagnoses or recommends treatment."
      />
      <form onSubmit={submit} className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          What would you like help with?
          <textarea
            required
            minLength={10}
            maxLength={1500}
            rows={5}
            value={concern}
            onChange={(event) => setConcern(event.target.value)}
            placeholder="e.g. I've been feeling overwhelmed with work stress and having trouble sleeping lately."
            className={`${fieldClass} h-auto py-3`}
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Type of doctor
            <select value={specialty} onChange={(event) => setSpecialty(event.target.value as Specialty | "")} className={fieldClass}>
              <option value="">Not sure</option>
              {SPECIALTIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Preferred language
            <select value={language} onChange={(event) => setLanguage(event.target.value)} className={fieldClass}>
              <option value="">Any language</option>
              {LANGUAGES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Budget per session
            <select value={budgetUsd} onChange={(event) => setBudgetUsd(Number(event.target.value))} className={fieldClass}>
              {BUDGETS_USD.map((budget) => (
                <option key={budget} value={budget}>
                  {budget >= NO_BUDGET_LIMIT ? "No limit" : `Up to ${formatFee(budget)}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="flex flex-col gap-3 rounded-2xl bg-secondary p-4">
          <legend className="sr-only">Confirmations</legend>
          <label className="flex items-start gap-3 text-sm text-foreground">
            <input type="checkbox" required checked={adult} onChange={(event) => setAdult(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
            I confirm that I am 18 years old or older.
          </label>
          <label className="flex items-start gap-3 text-sm text-foreground">
            <input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
            I agree that a short summary of my concern can be shared with the doctor I book.
          </label>
        </fieldset>

        {doctors.length === 0 && <ErrorNote>Loading specialists...</ErrorNote>}

        <Button type="submit" size="lg" disabled={loading} className="h-12 rounded-full text-base">
          {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {loading ? "Finding your matches..." : "Find my matches"}
        </Button>
      </form>
    </Page>
  );
}

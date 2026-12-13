import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAppState } from "@/components/app-state";
import { ErrorNote, fieldClass, Page, PageTitle } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { BUDGETS_USD, LANGUAGES, NO_BUDGET_LIMIT, SPECIALTIES, type Specialty } from "@/lib/catalog";
import { formatFee } from "@/lib/currency";
import { smartMatch } from "@/lib/medbridge.functions";

const DESCRIPTION =
  "Describe your concern in English or Roman Urdu and get up to three suggested doctors that fit your language and budget.";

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
  const { currency, setMatch } = useAppState();
  const match = useServerFn(smartMatch);
  const [concern, setConcern] = useState("");
  const [specialty, setSpecialty] = useState<Specialty | "">("");
  const [language, setLanguage] = useState<string>(LANGUAGES[0]);
  const [budgetUsd, setBudgetUsd] = useState<number>(NO_BUDGET_LIMIT);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      match({
        data: {
          concern: concern.trim(),
          language,
          budgetUsd,
          adult: true,
          consent: true,
          ...(specialty ? { specialty } : {}),
        },
      }),
    onSuccess: (result) => {
      setMatch(result);
      void navigate({ to: "/match/results" });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!adult || !consent) return;
    mutation.mutate();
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
            aria-describedby="concern-hint"
            placeholder="e.g. Mujhe kaam ka bohat stress hai aur neend theek nahi aati"
            className={`${fieldClass} h-auto py-3`}
          />
          <span id="concern-hint" className="text-xs font-normal text-muted-foreground">
            English or Roman Urdu. Demo only: please don't enter real medical information.
          </span>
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
                  {budget >= NO_BUDGET_LIMIT ? "No limit" : `Up to ${formatFee(budget, currency)}`}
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

        {mutation.isError && <ErrorNote>We couldn't find matches right now. Please check the form and try again.</ErrorNote>}

        <Button type="submit" size="lg" disabled={mutation.isPending} className="h-12 rounded-full text-base">
          {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          {mutation.isPending ? "Finding your matches..." : "Find my matches"}
        </Button>
      </form>
    </Page>
  );
}

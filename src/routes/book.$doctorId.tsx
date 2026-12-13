import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAppState } from "@/components/app-state";
import { DoctorAvatar, DoctorNotFound, EmptyState, ErrorNote, Fee, fieldClass, Page, PageTitle, RouteError, RoutePending, SlotTime } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createBooking } from "@/lib/medbridge.functions";
import { doctorQuery } from "@/lib/queries";

export const Route = createFileRoute("/book/$doctorId")({
  validateSearch: (search: Record<string, unknown>): { slot?: string } => {
    const slot = search["slot"];
    return typeof slot === "string" && slot ? { slot } : {};
  },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(doctorQuery(params.doctorId)),
  head: ({ loaderData }) => {
    const title = loaderData ? `Book ${loaderData.doctor.name} — MedBridge Global` : "Book a consultation — MedBridge Global";
    const description = "Pick a time slot, add your name and email, review and confirm your demo consultation.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: Booking,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: DoctorNotFound,
});

const STEP_LABELS = ["Pick a slot", "Your details", "Review", "Confirmed"];

function Booking() {
  const { doctorId } = Route.useParams();
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(doctorQuery(doctorId));
  const { doctor, slots } = data;
  const { match } = useAppState();
  const queryClient = useQueryClient();
  const book = useServerFn(createBooking);

  const open = slots.filter((slot) => !slot.is_booked);
  const [slotId, setSlotId] = useState<string | undefined>(() =>
    open.some((slot) => slot.id === search.slot) ? search.slot : undefined,
  );
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const slot = slots.find((item) => item.id === slotId);
  // The summary is shared only when Smart Match suggested this doctor (consent was given there).
  const summary =
    match?.kind === "matches" && match.matches.some((item) => item.doctorId === doctor.id) ? match.summary : undefined;

  const mutation = useMutation({
    mutationFn: () =>
      book({
        data: {
          doctorId: doctor.id,
          slotId: slotId ?? "",
          patientName: name.trim(),
          patientEmail: email.trim(),
          ...(summary ? { patientSummary: summary } : {}),
        },
      }),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["doctors", doctor.id] }),
        queryClient.invalidateQueries({ queryKey: ["bookings", doctor.id] }),
      ]);
      if (result.ok) {
        setNotice(null);
        setStep(3);
      } else if (result.reason === "taken") {
        setSlotId(undefined);
        setStep(0);
        setNotice("Sorry, that time slot has just been booked by someone else. Please pick another one.");
      } else {
        setNotice("We couldn't save your booking. Please try again.");
      }
    },
    onError: () => setNotice("We couldn't save your booking. Please check your details and try again."),
  });

  const submitDetails = (event: FormEvent) => {
    event.preventDefault();
    setStep(2);
  };

  return (
    <Page className="max-w-3xl">
      <PageTitle title="Book a consultation" />
      <div className="mb-6 flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card">
        <DoctorAvatar name={doctor.name} />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold text-foreground">{doctor.name}</p>
          <p className="text-sm text-muted-foreground">
            {doctor.specialty} · <Fee usd={doctor.fee_usd} /> per session
          </p>
        </div>
      </div>

      <ol aria-label="Booking steps" className="mb-6 grid grid-cols-4 gap-2">
        {STEP_LABELS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={cn(
              "rounded-full px-2 py-2 text-center text-xs font-semibold",
              index === step ? "bg-primary text-primary-foreground" : index < step ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground",
            )}
          >
            <span className="sm:hidden">{index + 1}</span>
            <span className="hidden sm:inline">{index + 1}. {label}</span>
          </li>
        ))}
      </ol>

      {notice && (
        <div className="mb-4">
          <ErrorNote>{notice}</ErrorNote>
        </div>
      )}

      <section className="rounded-3xl border border-border bg-card p-6 shadow-card">
        {step === 0 && (
          <>
            <h2 className="font-display text-xl font-semibold text-foreground">Pick a time slot</h2>
            <p className="mt-1 text-sm text-muted-foreground">Times are shown in your local time.</p>
            {open.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No open slots"
                  text="All of this doctor's time slots are booked. Try another doctor."
                  action={<Button asChild><Link to="/doctors">Browse doctors</Link></Button>}
                />
              </div>
            ) : (
              <>
                <div role="radiogroup" aria-label="Available time slots" className="mt-4 grid gap-2 sm:grid-cols-2">
                  {open.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={slotId === item.id}
                      onClick={() => setSlotId(item.id)}
                      className={cn(
                        "cursor-pointer rounded-xl border px-3 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                        slotId === item.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary hover:bg-secondary",
                      )}
                    >
                      <SlotTime iso={item.starts_at} />
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex justify-end">
                  <Button size="lg" disabled={!slot || slot.is_booked} onClick={() => { setNotice(null); setStep(1); }}>
                    Continue
                  </Button>
                </div>
              </>
            )}
          </>
        )}

        {step === 1 && (
          <form onSubmit={submitDetails} className="flex flex-col gap-4">
            <h2 className="font-display text-xl font-semibold text-foreground">Your details</h2>
            <p className="text-sm text-muted-foreground">This is a demo. Please use made-up details, not real personal information.</p>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Full name
              <input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Email
              <input required type="email" maxLength={200} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
            </label>
            <div className="mt-2 flex justify-between gap-3">
              <Button type="button" variant="outline" size="lg" onClick={() => setStep(0)}>Back</Button>
              <Button type="submit" size="lg">Review booking</Button>
            </div>
          </form>
        )}

        {step === 2 && slot && (
          <>
            <h2 className="font-display text-xl font-semibold text-foreground">Review your booking</h2>
            <dl className="mt-4 divide-y divide-border text-sm">
              {[
                ["Doctor", `${doctor.name} (${doctor.specialty})`],
                ["Name", name],
                ["Email", email],
              ].map(([term, value]) => (
                <div key={term} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-3">
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="break-words font-medium text-foreground">{value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-3">
                <dt className="text-muted-foreground">Time</dt>
                <dd className="font-medium text-foreground"><SlotTime iso={slot.starts_at} /></dd>
              </div>
              <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-3">
                <dt className="text-muted-foreground">Fee</dt>
                <dd className="font-medium text-foreground"><Fee usd={doctor.fee_usd} /> (no payment is taken in this demo)</dd>
              </div>
              {summary && (
                <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-3">
                  <dt className="text-muted-foreground">Summary shared with the doctor</dt>
                  <dd className="text-foreground">{summary}</dd>
                </div>
              )}
            </dl>
            <div className="mt-6 flex justify-between gap-3">
              <Button type="button" variant="outline" size="lg" disabled={mutation.isPending} onClick={() => setStep(1)}>Back</Button>
              <Button size="lg" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
                {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {mutation.isPending ? "Confirming..." : "Confirm booking"}
              </Button>
            </div>
          </>
        )}

        {step === 3 && slot && (
          <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 className="size-14 text-primary" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-foreground">Booking confirmed</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              {name}, your demo consultation with {doctor.name} is booked for <SlotTime iso={slot.starts_at} />. No payment
              was taken and no video call will take place.
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <Button asChild><Link to="/dashboard" search={{ doctor: doctor.id }}>See it in the doctor dashboard</Link></Button>
              <Button asChild variant="outline"><Link to="/doctors">Browse more doctors</Link></Button>
            </div>
          </div>
        )}
      </section>
    </Page>
  );
}

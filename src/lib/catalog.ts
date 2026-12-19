import { z } from "zod";

export const SPECIALTIES = [
  "Psychiatrist",
  "Psychologist",
  "Therapist",
  "Second-opinion specialist",
] as const;
export type Specialty = (typeof SPECIALTIES)[number];

export const SPECIALTY_INFO: Record<Specialty, { label: string; blurb: string }> = {
  Psychiatrist: {
    label: "Psychiatrists",
    blurb: "Medical doctors for a supportive conversation about your mental wellbeing.",
  },
  Psychologist: {
    label: "Psychologists",
    blurb: "Structured talk sessions for stress, pressure and difficult thoughts.",
  },
  Therapist: {
    label: "Therapists",
    blurb: "Warm, confidential space for relationships, grief and life changes.",
  },
  "Second-opinion specialist": {
    label: "Second opinions",
    blurb: "Specialists who explain your existing reports in plain language.",
  },
};

export const LANGUAGES = [
  "Arabic",
  "Bengali",
  "Chinese (Mandarin)",
  "Dutch",
  "English",
  "French",
  "German",
  "Hindi",
  "Indonesian",
  "Italian",
  "Japanese",
  "Korean",
  "Malay",
  "Persian",
  "Polish",
  "Portuguese",
  "Punjabi",
  "Russian",
  "Spanish",
  "Swahili",
  "Tamil",
  "Thai",
  "Turkish",
  "Urdu",
  "Vietnamese",
] as const;

export const COUNTRIES = [
  "Afghanistan", "Argentina", "Australia", "Austria", "Bangladesh", "Belgium", "Brazil", "Canada", "China",
  "Denmark", "Egypt", "Finland", "France", "Germany", "Greece", "India", "Indonesia", "Ireland", "Italy",
  "Japan", "Jordan", "Kenya", "Malaysia", "Mexico", "Netherlands", "New Zealand", "Nigeria", "Norway",
  "Pakistan", "Philippines", "Poland", "Portugal", "Qatar", "Russia", "Saudi Arabia", "Singapore",
  "South Africa", "South Korea", "Spain", "Sweden", "Switzerland", "Thailand", "Turkey", "UAE", "UK",
  "USA", "Vietnam",
] as const;

/** Budget choices in USD; the last one means "no limit". */
export const BUDGETS_USD = [30, 60, 100, 150, 1000] as const;
export const NO_BUDGET_LIMIT = 1000;

export const matchInputSchema = z.object({
  concern: z.string().trim().min(10).max(1500),
  specialty: z.enum(SPECIALTIES).optional(),
  language: z.string().trim().min(2).max(40).optional(),
  budgetUsd: z.number().int().min(1).max(NO_BUDGET_LIMIT),
  adult: z.literal(true),
  consent: z.literal(true),
});
export type MatchInput = z.infer<typeof matchInputSchema>;

export type MatchResult =
  | { kind: "crisis" }
  | {
      kind: "matches";
      source: "ai" | "fallback";
      summary: string;
      matches: { doctorId: string; reason: string }[];
    };

export const doctorInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  specialty: z.enum(SPECIALTIES),
  focus: z.string().trim().max(160),
  country: z.string().trim().min(2).max(60),
  languages: z.array(z.string().trim().min(2).max(40)).min(1).max(12),
  feeUsd: z.number().int().min(1).max(1000),
  yearsExperience: z.number().int().min(0).max(70),
  bio: z.string().trim().min(10).max(1200),
});
export type DoctorInput = z.infer<typeof doctorInputSchema>;

export const bookingInputSchema = z.object({
  doctorId: z.uuid(),
  slotId: z.uuid(),
  patientName: z.string().trim().min(2).max(80),
  patientEmail: z.email().max(200),
  patientSummary: z.string().trim().max(1500).optional(),
});
export type BookingInput = z.infer<typeof bookingInputSchema>;

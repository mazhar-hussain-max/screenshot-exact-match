import { describe, expect, it } from "vitest";
import { formatFee, PKR_PER_USD } from "@/lib/currency";
import { detectCrisis, fallbackMatches, fallbackSummary, type MatchDoctor } from "@/lib/match-logic";

const doctor = (id: string, specialty: string, languages: string[], fee_usd: number): MatchDoctor => ({
  id,
  name: `Dr. ${id}`,
  specialty,
  focus: "",
  country: "UK",
  languages,
  fee_usd,
});

const DOCTORS = [
  doctor("a", "Psychologist", ["English"], 90),
  doctor("b", "Psychologist", ["Urdu", "English"], 25),
  doctor("c", "Therapist", ["Urdu", "English"], 18),
  doctor("d", "Psychiatrist", ["German", "English"], 110),
  doctor("e", "Psychiatrist", ["Urdu", "English"], 35),
];

describe("currency", () => {
  it("converts fees at 1 USD = 280 PKR", () => {
    expect(PKR_PER_USD).toBe(280);
    expect(formatFee(120, "USD")).toBe("$120");
    expect(formatFee(120, "PKR")).toBe("Rs 33,600");
  });
});

describe("crisis detection", () => {
  it.each([
    "I want to kill myself",
    "Lately I have been thinking about suicide",
    "mein khudkushi karna chahta hoon",
    "I keep wanting to hurt myself",
    "My father has severe chest pain and can't breathe",
  ])("flags %s", (text) => {
    expect(detectCrisis(text)).toBe(true);
  });

  it("does not flag an everyday concern", () => {
    expect(detectCrisis("Mujhe kaam ka bohat stress hai aur neend theek nahi aati")).toBe(false);
    expect(detectCrisis("I would like a second opinion on my knee scan report")).toBe(false);
  });
});

describe("fallback matching", () => {
  it("returns at most 3 doctors, never above the budget", () => {
    const matches = fallbackMatches(DOCTORS, { language: "English", budgetUsd: 60 });
    expect(matches.map((match) => match.doctorId)).toEqual(["c", "b", "e"]);
  });

  it("puts doctors matching both specialty and language first", () => {
    const matches = fallbackMatches(DOCTORS, { specialty: "Psychiatrist", language: "Urdu", budgetUsd: 1000 });
    expect(matches[0]?.doctorId).toBe("e");
    expect(matches).toHaveLength(3);
  });

  it("returns nothing when no doctor fits the budget", () => {
    expect(fallbackMatches(DOCTORS, { language: "Urdu", budgetUsd: 10 })).toEqual([]);
  });

  it("writes a summary that only restates the form answers", () => {
    const summary = fallbackSummary({ concern: "Work stress and poor sleep", language: "Urdu", budgetUsd: 60, specialty: "Psychologist" });
    expect(summary).toContain("Work stress and poor sleep");
    expect(summary).toContain("Urdu");
    expect(summary).toContain("$60");
  });
});

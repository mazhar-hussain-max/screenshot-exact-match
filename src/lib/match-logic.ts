import { NO_BUDGET_LIMIT, type MatchInput } from "./catalog";

export type MatchDoctor = {
  id: string;
  name: string;
  specialty: string;
  focus: string;
  country: string;
  languages: string[];
  fee_usd: number;
};

// Words that mean the person may be in danger. English and Roman Urdu.
const CRISIS_PATTERNS: RegExp[] = [
  /suicid/,
  /kill(ing)?\s+(myself|my\s*self)/,
  /end(ing)?\s+(my|it)\s+(life|all)/,
  /(want|wish|going)\s+to\s+die/,
  /don'?t\s+want\s+to\s+(live|be\s+alive)/,
  /take\s+my\s+(own\s+)?life/,
  /self[\s-]*harm/,
  /(hurt|harm|cut|cutting)\s+(myself|my\s*self)/,
  /overdos/,
  /khud\s*k[ua]sh?i/,
  /mar(na|\s*jana|\s*jaun|\s*jaon)\s+chaht/,
  /(apni\s+)?jaan\s+(le|de|dena|lena)/,
  /zindagi\s+khatam/,
  /jeena\s+nahi/,
  /(can'?t|cannot|can\s+not)\s+breathe/,
  /saans\s+(nahi|nhi)/,
  /chest\s+pain/,
  /seene\s+(mein|me)\s+(dard|shadeed)/,
  /heart\s+attack/,
  /\bstroke\b/,
  /unconscious|behosh/,
  /(severe|heavy)\s+bleeding/,
  /seizure/,
  /emergency/,
];

/** True when the text suggests suicide, self-harm or a medical emergency. */
export function detectCrisis(text: string): boolean {
  const normalised = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalised));
}

export function withinBudget<T extends MatchDoctor>(doctors: T[], budgetUsd: number): T[] {
  return doctors.filter((doctor) => doctor.fee_usd <= budgetUsd);
}

function speaks(doctor: MatchDoctor, language: string): boolean {
  return doctor.languages.some((l) => l.toLowerCase() === language.toLowerCase());
}

/** Used when the AI is unavailable: match on specialty, language and budget only. */
export function fallbackMatches(
  doctors: MatchDoctor[],
  input: Pick<MatchInput, "specialty" | "language" | "budgetUsd">,
): { doctorId: string; reason: string }[] {
  return withinBudget(doctors, input.budgetUsd)
    .map((doctor) => {
      const specialtyMatch = input.specialty !== undefined && doctor.specialty === input.specialty;
      const languageMatch = input.language === undefined || speaks(doctor, input.language);
      return { doctor, specialtyMatch, languageMatch };
    })
    .filter((entry) => entry.specialtyMatch || entry.languageMatch)
    .sort(
      (a, b) =>
        Number(b.specialtyMatch) +
        Number(b.languageMatch) -
        (Number(a.specialtyMatch) + Number(a.languageMatch)) ||
        a.doctor.fee_usd - b.doctor.fee_usd,
    )
    .slice(0, 3)
    .map(({ doctor, specialtyMatch, languageMatch }) => {
      const parts: string[] = [];
      if (specialtyMatch) parts.push(`is a ${doctor.specialty.toLowerCase()}, as you asked`);
      if (input.language !== undefined && languageMatch) parts.push(`speaks ${input.language}`);
      parts.push(
        input.budgetUsd >= NO_BUDGET_LIMIT
          ? `charges $${doctor.fee_usd} per session`
          : `fits your budget at $${doctor.fee_usd} per session`,
      );
      return { doctorId: doctor.id, reason: `${doctor.name} ${joinParts(parts)}.` };
    });
}

function joinParts(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1) ?? ""}`;
}

/** A neutral summary that only restates what the person selected and wrote. */
export function fallbackSummary(input: Pick<MatchInput, "concern" | "specialty" | "language" | "budgetUsd">): string {
  const concern = input.concern.trim().replace(/\s+/g, " ");
  const excerpt = concern.length > 280 ? `${concern.slice(0, 277).trimEnd()}...` : concern;
  const seeking = input.specialty
    ? `a conversation with a ${input.specialty.toLowerCase()}`
    : "a talk-based consultation";
  const budget =
    input.budgetUsd >= NO_BUDGET_LIMIT ? "" : ` Their budget is up to $${input.budgetUsd} per session.`;
  const language = input.language ? `prefers to speak ${input.language}` : "has no language preference";
  return `The patient is looking for ${seeking} and ${language}. In their own words: "${excerpt}"${budget}`;
}

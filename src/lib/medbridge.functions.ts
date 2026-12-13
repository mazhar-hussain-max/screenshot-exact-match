import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  bookingInputSchema,
  doctorInputSchema,
  matchInputSchema,
  type MatchResult,
} from "./catalog";
import { detectCrisis, fallbackMatches, fallbackSummary, withinBudget } from "./match-logic";
import { askGeminiForMatches } from "./gemini.server";
import { getPublicClient } from "./supabase-public.server";

export const listDoctors = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await getPublicClient()
    .from("doctors")
    .select("*")
    .order("created_at", { ascending: false })
    .order("name", { ascending: true });
  if (error) throw new Error("Could not load doctors");
  return data;
});

export const getDoctor = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => {
    const supabase = getPublicClient();
    const [doctor, slots] = await Promise.all([
      supabase.from("doctors").select("*").eq("id", data.id).maybeSingle(),
      supabase
        .from("time_slots")
        .select("id, starts_at, is_booked")
        .eq("doctor_id", data.id)
        .order("starts_at", { ascending: true }),
    ]);
    if (doctor.error || slots.error) throw new Error("Could not load this doctor");
    if (!doctor.data) return null;
    return { doctor: doctor.data, slots: slots.data };
  });

export const createDoctor = createServerFn({ method: "POST" })
  .inputValidator((d) => doctorInputSchema.parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await getPublicClient()
      .from("doctors")
      .insert({
        name: data.name,
        specialty: data.specialty,
        focus: data.focus,
        country: data.country,
        languages: data.languages,
        fee_usd: data.feeUsd,
        years_experience: data.yearsExperience,
        bio: data.bio,
        verified: false,
      })
      .select("id")
      .single();
    if (error) {
      console.error("createDoctor failed", error.code);
      return { ok: false as const };
    }
    return { ok: true as const, id: row.id };
  });

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => bookingInputSchema.parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await getPublicClient()
      .from("bookings")
      .insert({
        doctor_id: data.doctorId,
        slot_id: data.slotId,
        patient_name: data.patientName,
        patient_email: data.patientEmail,
        patient_summary: data.patientSummary ?? null,
      })
      .select("id")
      .single();
    if (error) {
      // 23505: the slot was already booked by someone else.
      if (error.code === "23505") return { ok: false as const, reason: "taken" as const };
      console.error("createBooking failed", error.code);
      return { ok: false as const, reason: "error" as const };
    }
    return { ok: true as const, id: row.id };
  });

export const listDoctorBookings = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ doctorId: z.uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { data: rows, error } = await getPublicClient()
      .from("bookings")
      .select("id, patient_name, patient_email, patient_summary, created_at, time_slots(starts_at)")
      .eq("doctor_id", data.doctorId);
    if (error) throw new Error("Could not load bookings");
    const now = Date.now();
    return rows
      .map((row) => ({
        id: row.id,
        patientName: row.patient_name,
        patientEmail: row.patient_email,
        patientSummary: row.patient_summary,
        startsAt: row.time_slots.starts_at,
      }))
      .filter((row) => new Date(row.startsAt).getTime() >= now)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  });

export const smartMatch = createServerFn({ method: "POST" })
  .inputValidator((d) => matchInputSchema.parse(d))
  .handler(async ({ data }): Promise<MatchResult> => {
    // Safety first: never match when the text suggests a crisis or emergency.
    if (detectCrisis(data.concern)) return { kind: "crisis" };

    const { data: doctors, error } = await getPublicClient()
      .from("doctors")
      .select("id, name, specialty, focus, country, languages, fee_usd");
    if (error) throw new Error("Could not load doctors");

    const affordable = withinBudget(doctors, data.budgetUsd);
    const ai = affordable.length > 0 ? await askGeminiForMatches(data, affordable) : null;

    if (ai) {
      if (ai.crisis) return { kind: "crisis" };
      const known = new Set(affordable.map((doctor) => doctor.id));
      const seen = new Set<string>();
      const matches = ai.matches
        .filter((match) => {
          if (!known.has(match.doctor_id) || seen.has(match.doctor_id)) return false;
          seen.add(match.doctor_id);
          return true;
        })
        .slice(0, 3)
        .map((match) => ({ doctorId: match.doctor_id, reason: match.reason.trim().slice(0, 240) }));
      const summary = ai.summary.trim().slice(0, 800);
      if (matches.length > 0 && summary.length > 0) {
        return { kind: "matches", source: "ai", summary, matches };
      }
    }

    return {
      kind: "matches",
      source: "fallback",
      summary: fallbackSummary(data),
      matches: fallbackMatches(affordable, data),
    };
  });

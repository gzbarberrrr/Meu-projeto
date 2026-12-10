"use server";

import { z } from "zod";
import { COUNTRIES, DELETE_WORDS } from "@/i18n/locales";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { isAdult, parseIsoDate } from "@/lib/age";
import { canChooseWeightLoss } from "@/lib/nutrition/targets";
import { addDays, isIsoDate, weekStart } from "@/lib/dates";
import { generateWeekPlan } from "@/server/plans/generate";
import { unexplainedWeightLoss } from "@/lib/health/red-flags";
import { CONSENT_VERSIONS } from "@/config/consents";
import { routing, type Locale } from "@/i18n/routing";
import { SYMPTOMS } from "@/lib/quiz/definition";
import { getStripe, isStripeConfigured } from "@/server/billing/stripe";
import { recalculateTargets } from "./targets";
import { getAppProfile, profileToday } from "./profile";

const PHASES = ["perimenopause", "menopause", "postmenopause", "surgical_or_treatment", "unknown"] as const;
const HRT = ["yes", "no", "considering", "prefer_not_to_say"] as const;
const GOALS = ["lose_weight", "more_energy", "sleep_better", "strength_and_bones", "manage_symptoms"] as const;
const ACTIVITY = ["sedentary", "light", "moderate", "active", "very_active"] as const;
const STRENGTH = ["never", "sometimes", "regularly"] as const;
const LIMITATIONS = ["knees", "back", "shoulders", "pelvic_floor"] as const;
const RESTRICTIONS = ["vegetarian", "lactose_free", "gluten_free", "fish_free"] as const;
const COOKING = ["min_15", "min_30", "enjoys_cooking"] as const;

const profileSchema = z.object({
  name: z.string().trim().min(1).max(60),
  birth_date: z.string().refine((v) => parseIsoDate(v) !== null, "invalid"),
  country: z.enum(COUNTRIES).nullable(),
  phase: z.enum(PHASES),
  hrt: z.enum(HRT),
  goal: z.enum(GOALS),
  height_cm: z.coerce.number().min(120).max(220),
  activity_level: z.enum(ACTIVITY),
  strength_experience: z.enum(STRENGTH),
  limitations: z.array(z.enum(LIMITATIONS)),
  restrictions: z.array(z.enum(RESTRICTIONS)),
  foods_to_avoid: z.array(z.string().trim().min(1).max(40)).max(30),
  cooking_time: z.enum(COOKING),
  symptoms: z.array(z.enum(SYMPTOMS)).max(SYMPTOMS.length),
  main_symptom: z.enum(SYMPTOMS).nullable(),
});

export type MeFormState = { ok?: "saved" | "savedTargets"; error?: "invalid" | "underAge" | "server" | "goalBlocked"; fields?: string[] } | null;

export async function updateProfile(_: MeFormState, form: FormData): Promise<MeFormState> {
  const { user } = await getCurrentUser();
  if (!user) return { error: "server" };
  const parsed = profileSchema.safeParse({
    name: form.get("name"),
    birth_date: form.get("birth_date"),
    country: form.get("country") || null,
    phase: form.get("phase"),
    hrt: form.get("hrt"),
    goal: form.get("goal"),
    height_cm: String(form.get("height_cm") ?? "").replace(",", "."),
    activity_level: form.get("activity_level"),
    strength_experience: form.get("strength_experience"),
    limitations: form.getAll("limitations"),
    restrictions: form.getAll("restrictions"),
    foods_to_avoid: String(form.get("foods_to_avoid") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    cooking_time: form.get("cooking_time"),
    symptoms: form.getAll("symptoms"),
    main_symptom: form.get("main_symptom") || null,
  });
  if (!parsed.success) return { error: "invalid", fields: parsed.error.issues.map((i) => String(i.path[0])) };
  const v = parsed.data;
  // O sintoma principal é sempre um dos sintomas dela.
  if (v.main_symptom && !v.symptoms.includes(v.main_symptom)) v.symptoms.push(v.main_symptom);
  v.symptoms = [...new Set(v.symptoms)];
  if (!isAdult(parseIsoDate(v.birth_date)!)) return { error: "underAge", fields: ["birth_date"] };

  const supabase = await createClient();
  if (v.goal === "lose_weight") {
    const { data: w } = await supabase
      .from("weight_logs")
      .select("weight_kg")
      .eq("user_id", user.id)
      .not("weight_kg", "is", null)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (w?.weight_kg && !canChooseWeightLoss(Number(w.weight_kg), v.height_cm)) return { error: "goalBlocked", fields: ["goal"] };
  }
  const { error } = await supabase.from("profiles").update(v).eq("id", user.id);
  if (error) return { error: error.message.includes("18") ? "underAge" : "server" };

  const profile = await getAppProfile();
  const today = profileToday(profile);
  const targets = await recalculateTargets(createServiceClient(), user.id, today).catch(() => null);
  // Restrições, objetivo ou limitações podem ter mudado: refazer o plano a partir de hoje (mantendo o que já fez).
  await generateWeekPlan(user.id, { date: today, fromDate: today }).catch(() => null);
  return { ok: targets ? "savedTargets" : "saved" };
}

export type WeightFormState = { ok?: boolean; error?: "invalid" | "server"; unexplainedLoss?: boolean } | null;

export async function addWeight(_: WeightFormState, form: FormData): Promise<WeightFormState> {
  const { user } = await getCurrentUser();
  if (!user) return { error: "server" };
  const profile = await getAppProfile();
  const today = profileToday(profile);
  const num = (k: string) => {
    const raw = String(form.get(k) ?? "").replace(",", ".").trim();
    return raw ? Number(raw) : null;
  };
  const date = String(form.get("date") ?? today);
  const weight = num("weight_kg");
  const waist = num("waist_cm");
  const validWeight = weight === null || (Number.isFinite(weight) && weight >= 30 && weight <= 300);
  const validWaist = waist === null || (Number.isFinite(waist) && waist >= 40 && waist <= 200);
  if (!isIsoDate(date) || date > today || (weight === null && waist === null) || !validWeight || !validWaist) return { error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("weight_logs")
    .upsert({ user_id: user.id, date, weight_kg: weight, waist_cm: waist }, { onConflict: "user_id,date" });
  if (error) return { error: "server" };

  // O peso entra nas metas: recalcular (e nunca permitir perder peso com IMC < 20).
  if (weight !== null && date === today) {
    await recalculateTargets(createServiceClient(), user.id, today).catch(() => null);
    // O plano de hoje fica como está; a partir de amanhã segue as novas metas.
    const tomorrow = addDays(today, 1);
    if (weekStart(tomorrow) === weekStart(today)) await generateWeekPlan(user.id, { date: today, fromDate: tomorrow }).catch(() => null);
  }
  const { data: logs } = await supabase.from("weight_logs").select("date, weight_kg").eq("user_id", user.id).order("date");
  return { ok: true, unexplainedLoss: unexplainedWeightLoss((logs ?? []).map((l) => ({ date: l.date, weight_kg: l.weight_kg == null ? null : Number(l.weight_kg) })), profile?.goal) };
}

/** Consentimentos que se podem mudar aqui (o de saúde só se retira apagando a conta). */
export async function setConsent(kind: "marketing" | "analytics", granted: boolean): Promise<{ ok: boolean }> {
  if (!["marketing", "analytics"].includes(kind) || typeof granted !== "boolean") return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("consents").insert({ user_id: user.id, kind, version: CONSENT_VERSIONS[kind], granted });
  return { ok: !error };
}

export async function setProfileLocale(locale: string): Promise<{ ok: boolean }> {
  if (!routing.locales.includes(locale as Locale)) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ locale }).eq("id", user.id);
  return { ok: !error };
}

export type DeleteState = { error?: "confirm" | "server" } | null;

/** Apagar a conta e todos os dados, com confirmação (RGPD). */
export async function deleteAccount(_: DeleteState, form: FormData): Promise<DeleteState> {
  if (!Object.values(DELETE_WORDS).includes(String(form.get("confirm") ?? "").trim().toUpperCase())) return { error: "confirm" };
  if (!isSupabaseConfigured()) return { error: "server" };
  const { user } = await getCurrentUser();
  if (!user) return { error: "server" };
  const admin = createServiceClient();

  // 1. Cancelar a subscrição no Stripe (para não voltar a cobrar).
  const { data: sub } = await admin.from("subscriptions").select("stripe_subscription_id, status").eq("user_id", user.id).maybeSingle();
  if (sub?.stripe_subscription_id && isStripeConfigured() && !["canceled", "incomplete_expired"].includes(sub.status)) {
    try {
      await getStripe().subscriptions.cancel(sub.stripe_subscription_id);
    } catch {
      return { error: "server" };
    }
  }
  // 2. Apagar as fotografias privadas.
  for (const bucket of ["meal-photos", "progress-photos"]) {
    try {
      const { data: files } = await admin.storage.from(bucket).list(user.id, { limit: 1000 });
      if (files?.length) await admin.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
    } catch {
      // sem armazenamento configurado
    }
  }
  // 3. Apagar a utilizadora: todas as tabelas têm "on delete cascade".
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "server" };
  await (await createClient()).auth.signOut().catch(() => null);

  const locale = await getLocale();
  redirect(locale === routing.defaultLocale ? "/conta-apagada" : `/${locale}/conta-apagada`);
}

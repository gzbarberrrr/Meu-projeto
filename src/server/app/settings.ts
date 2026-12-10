"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const reminder = z.object({ on: z.boolean(), time });
const remindersSchema = z
  .object({ checkin: reminder, water: reminder, workout: reminder, bedtime: reminder, dinner: reminder, weekly_report: reminder })
  .partial()
  .strict();

/** Guarda os lembretes (junta aos que já existem). */
export async function saveReminders(input: unknown): Promise<{ ok: boolean }> {
  const parsed = remindersSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("reminders").eq("id", user.id).maybeSingle();
  const merged = { ...((data?.reminders as object) ?? {}), ...parsed.data };
  const { error } = await supabase.from("profiles").update({ reminders: merged }).eq("id", user.id);
  return { ok: !error };
}

const pushSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(10).max(100) }),
});

/** Guarda a autorização de notificações deste aparelho. */
export async function savePushSubscription(input: unknown): Promise<{ ok: boolean }> {
  const parsed = pushSchema.safeParse(input);
  if (!parsed.success || !parsed.data.endpoint.startsWith("https://")) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", parsed.data.endpoint);
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ user_id: user.id, endpoint: parsed.data.endpoint, p256dh: parsed.data.keys.p256dh, auth: parsed.data.keys.auth });
  return { ok: !error };
}

/** Fim do onboarding (só uma vez; a data não pode ser escrita diretamente pelo browser). */
export async function completeOnboarding(): Promise<{ ok: boolean }> {
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_onboarding");
  return { ok: !error };
}

/** Preferências simples do perfil (interruptores). */
export async function setPreference(key: "hide_calories" | "hide_weight" | "ai_enabled" | "weekly_email", value: boolean): Promise<{ ok: boolean }> {
  if (!["hide_calories", "hide_weight", "ai_enabled", "weekly_email"].includes(key) || typeof value !== "boolean") return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ [key]: value }).eq("id", user.id);
  return { ok: !error };
}

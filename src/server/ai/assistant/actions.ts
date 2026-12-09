"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";
import { CHECKIN_SYMPTOMS } from "@/lib/checkin/schema";
import { getAppProfile, profileToday } from "@/server/app/profile";

/** 👍 / 👎 numa resposta do assistente. */
export async function setMessageFeedback(messageId: number, value: 1 | -1 | null): Promise<{ ok: boolean }> {
  if (!Number.isInteger(messageId) || ![1, -1, null].includes(value)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("ai_messages").update({ feedback: value }).eq("id", messageId).eq("role", "assistant");
  return { ok: !error };
}

/** Apagar uma conversa (e todas as mensagens dela). */
export async function deleteConversation(id: string): Promise<{ ok: boolean }> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("ai_conversations").delete().eq("id", id);
  return { ok: !error };
}

/** Junta um sintoma ao registo de hoje, só depois de ela confirmar a proposta do assistente. */
export async function addSymptomToday(symptom: string): Promise<{ ok: boolean }> {
  if (!(CHECKIN_SYMPTOMS as readonly string[]).includes(symptom)) return { ok: false };
  const { user } = await getCurrentUser();
  if (!user) return { ok: false };
  const today = profileToday(await getAppProfile());
  const supabase = await createClient();
  const { data: existing } = await supabase.from("checkins").select("id, symptoms").eq("user_id", user.id).eq("date", today).maybeSingle();
  if (existing) {
    const list = Array.isArray(existing.symptoms) ? (existing.symptoms as string[]) : [];
    if (list.includes(symptom)) return { ok: true };
    const { error } = await supabase.from("checkins").update({ symptoms: [...list, symptom] }).eq("id", existing.id);
    return { ok: !error };
  }
  const { error } = await supabase.from("checkins").insert({ user_id: user.id, date: today, symptoms: [symptom] });
  return { ok: !error };
}

import "server-only";
import { localePrefix } from "@/i18n/locales";
import { Resend } from "resend";
import { publicEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";
import { getNutritionist, testimonials } from "@/config/site";
import { getQuizSession, canUseServerStorage } from "@/server/quiz/sessions";
import { createOfferToken, hasTokenSecret, sign } from "@/server/security/tokens";
import type { Locale } from "@/i18n/routing";
import { MARKETING_TEMPLATES, renderEmail, type FunnelTemplate, type RenderInput, type UserTemplate } from "./templates";

const OFFER_VALID_MS = 48 * 60 * 60 * 1000;

let resend: Resend | null = null;

interface Delivery {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
}

/** Envia pelo Resend; sem chave configurada (desenvolvimento), só regista na consola. */
async function deliver(d: Delivery): Promise<string> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] "${d.subject}" (envio desligado: RESEND_API_KEY em falta)`);
    return "dev";
  }
  resend ??= new Resend(key);
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "NutriPhase <ola@nutriphase.app>",
    to: d.to,
    subject: d.subject,
    html: d.html,
    text: d.text,
    headers: d.unsubscribeUrl
      ? { "List-Unsubscribe": `<${d.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
      : undefined,
  });
  if (error || !data) throw new Error(error?.message ?? "falha no envio");
  return data.id;
}


export function unsubscribeUrl(kind: "s" | "u", id: string) {
  if (!hasTokenSecret()) return undefined;
  return `${publicEnv.siteUrl}/api/email/cancelar?${kind}=${id}&t=${sign("unsubscribe", `${kind}:${id}`)}`;
}

/**
 * Regista o envio antes de enviar (o índice único impede duplicados, mesmo com dois pedidos
 * ao mesmo tempo) e atualiza o estado no fim. Devolve false se já tinha sido tratado.
 */
async function withLog(key: { quiz_session_id?: string; user_id?: string }, template: string, send: () => Promise<string | null>) {
  const db = createServiceClient();
  const { data: row, error } = await db.from("email_log").insert({ ...key, template, status: "sent" }).select("id").maybeSingle();
  if (error || !row) return false; // já enviado (ou a ser enviado por outro pedido)
  try {
    const providerId = await send();
    await db
      .from("email_log")
      .update(providerId ? { provider_id: providerId } : { status: "skipped" })
      .eq("id", row.id);
    return providerId !== null;
  } catch (e) {
    await db.from("email_log").update({ status: "failed" }).eq("id", row.id);
    throw e;
  }
}

/** Emails do funil (antes de pagar), ligados à sessão do quiz. */
export async function sendFunnelEmail(quizSessionId: string, template: FunnelTemplate) {
  if (!canUseServerStorage()) return false;
  const quiz = await getQuizSession(quizSessionId);
  if (!quiz?.email || quiz.unsubscribed_at) return false;
  const marketing = MARKETING_TEMPLATES.includes(template);
  if (marketing && (quiz.converted || quiz.consents.marketing?.granted !== true)) return false;

  return withLog({ quiz_session_id: quiz.id }, template, async () => {
    const base = `${publicEnv.siteUrl}${localePrefix(quiz.locale)}`;
    const input: RenderInput = {
      locale: quiz.locale,
      template,
      name: quiz.name,
      ctaUrl: template === "plan_ready" ? `${base}/resultado?s=${quiz.id}` : `${base}/planos?s=${quiz.id}`,
      unsubscribeUrl: unsubscribeUrl("s", quiz.id),
    };
    // Conteúdos que dependem de dados reais: sem eles, o email não sai (fica "skipped").
    const ready = await fillFunnelContent(template, input, quiz.id);
    if (!ready) return null;
    if (marketing && !input.unsubscribeUrl) return null; // marketing sem ligação para sair: nunca
    const email = renderEmail(input);
    return deliver({ to: quiz.email!, ...email, unsubscribeUrl: input.unsubscribeUrl });
  });
}

async function fillFunnelContent(template: FunnelTemplate, input: RenderInput, quizId: string): Promise<boolean> {
  const locale = input.locale;
  switch (template) {
    case "recovery_recipe": {
      const { data } = await createServiceClient()
        .from("recipes")
        .select("title, prep_minutes")
        .eq("published", true)
        .contains("helps_symptoms", ["hot_flashes"])
        .contains("meal_types", ["dinner"])
        .limit(1)
        .maybeSingle();
      if (!data) return false;
      const title = (data.title as Record<string, string>)[locale] ?? (data.title as Record<string, string>)["pt-PT"];
      input.values = { recipe: title, minutes: data.prep_minutes };
      return true;
    }
    case "recovery_nutritionist": {
      const n = getNutritionist();
      if (!n?.story?.[locale]) return false;
      input.values = { nutritionist: n.name, credential: n.credential };
      input.extraParagraphs = [n.story[locale]!];
      return true;
    }
    case "recovery_testimonial": {
      const item = testimonials.find((entry) => entry.text[locale]);
      if (!item) return false;
      input.values = { author: item.author, age: item.age };
      input.extraParagraphs = [`“${item.text[locale]!}”`];
      return true;
    }
    case "recovery_offer": {
      if (!process.env.STRIPE_RECOVERY_COUPON_ID || !hasTokenSecret()) return false;
      const token = createOfferToken(quizId, OFFER_VALID_MS);
      input.ctaUrl = `${input.ctaUrl}&oferta=${token}`;
      input.values = { date: formatDate(new Date(Date.now() + OFFER_VALID_MS), locale) };
      return true;
    }
    default:
      return true;
  }
}

/** Emails de quem já tem conta (boas-vindas, aviso do fim do período grátis, relatório semanal). */
export async function sendUserEmail(
  userId: string,
  to: string,
  locale: Locale,
  template: UserTemplate,
  data: { name: string | null; values?: Record<string, string | number>; extraParagraphs?: string[] },
) {
  if (!canUseServerStorage()) return false;
  return withLog({ user_id: userId }, template, async () => {
    const base = `${publicEnv.siteUrl}${localePrefix(locale)}`;
    // Sem sessão, a página do relatório leva primeiro a "Entrar" e depois volta ao relatório.
    const ctaUrl =
      template === "trial_ending"
        ? `${publicEnv.siteUrl}/api/stripe/portal?locale=${locale}`
        : template === "weekly_report"
          ? `${base}/sentir/relatorio`
          : `${base}/entrar?seguinte=${encodeURIComponent("/hoje")}`;
    const email = renderEmail({ locale, template, name: data.name, ctaUrl, values: data.values, extraParagraphs: data.extraParagraphs });
    return deliver({ to, ...email });
  });
}

/** Avisos internos ao administrador (ex.: teto de gasto com IA). Sem dados de utilizadoras. */
export async function sendAdminEmail(subject: string, text: string) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) {
    console.warn(`[admin] ${subject} (ADMIN_EMAIL em falta: aviso só no registo)`);
    return false;
  }
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  await deliver({ to, subject, html: `<p>${escaped}</p>`, text });
  return true;
}

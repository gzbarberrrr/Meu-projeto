import "server-only";
import { createTranslator } from "next-intl";
import ptPT from "../../../messages/pt-PT.json";
import ptBR from "../../../messages/pt-BR.json";
import type { Locale } from "@/i18n/routing";

export type FunnelTemplate =
  | "plan_ready"
  | "recovery_recipe"
  | "recovery_myth"
  | "recovery_nutritionist"
  | "recovery_testimonial"
  | "recovery_offer";
export type UserTemplate = "welcome" | "trial_ending" | "weekly_report";
export type EmailTemplate = FunnelTemplate | UserTemplate;

/** Emails que são marketing: só com consentimento e sempre com ligação para deixar de receber. */
export const MARKETING_TEMPLATES: EmailTemplate[] = [
  "recovery_recipe",
  "recovery_myth",
  "recovery_nutritionist",
  "recovery_testimonial",
  "recovery_offer",
];

export interface RenderInput {
  locale: Locale;
  template: EmailTemplate;
  name: string | null;
  ctaUrl: string;
  unsubscribeUrl?: string;
  /** Valores para os textos (data, receita, preço…). */
  values?: Record<string, string | number>;
  /** Parágrafos extra já traduzidos (ex.: história da nutricionista, testemunho). */
  extraParagraphs?: string[];
}

export interface RenderedEmail {
  subject: string;
  preview: string;
  html: string;
  text: string;
}

interface LooseTranslator {
  (key: string, values?: Record<string, string | number>): string;
  raw(key: string): unknown;
}

const MESSAGES = { "pt-PT": ptPT, "pt-BR": ptBR } as const;

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function renderEmail(input: RenderInput): RenderedEmail {
  // Chaves dinâmicas (por modelo): tradutor sem verificação estática das chaves.
  const t = createTranslator({ locale: input.locale, messages: MESSAGES[input.locale], namespace: "Emails" }) as unknown as LooseTranslator;
  const values = { name: input.name ?? "", ...(input.values ?? {}) };
  const key = input.template;

  const subject = t(`${key}.subject`, values);
  const preview = t(`${key}.preview`, values);
  const greeting = input.name ? t("greeting", { name: input.name }) : t("greetingNoName");
  const raw = t.raw(key) as { body?: string[]; intro?: string };
  // Os parágrafos podem ter parâmetros: traduzir cada um com os valores.
  const body = (raw.body ?? []).map((_, i) => t(`${key}.body.${i}`, values));
  const intro = raw.intro ? [t(`${key}.intro`, values)] : [];
  const paragraphs = [greeting, ...intro, ...(input.extraParagraphs ?? []), ...body];
  const cta = t(`${key}.cta`);
  const footer = t("footer");
  const unsubscribe = t("unsubscribe");

  const p = (text: string) => `<p style="margin:0 0 16px;font-size:17px;line-height:1.6;color:#2B2227">${escapeHtml(text)}</p>`;
  const html = `<!doctype html>
<html lang="${input.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#FBF7F2;font-family:Inter,Segoe UI,Roboto,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${escapeHtml(preview)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF7F2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #EDE4DA;border-radius:16px">
<tr><td style="padding:28px 28px 8px;font-family:Georgia,serif;font-size:26px;font-weight:bold;color:#6B3E5E">NutriPhase</td></tr>
<tr><td style="padding:12px 28px 8px">
${paragraphs.map(p).join("\n")}
<p style="margin:24px 0"><a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background:#6B3E5E;color:#FFFFFF;text-decoration:none;font-weight:bold;font-size:17px;padding:14px 24px;border-radius:12px">${escapeHtml(cta)}</a></p>
</td></tr>
<tr><td style="padding:16px 28px 28px;border-top:1px solid #EDE4DA">
<p style="margin:0 0 8px;font-size:16px;line-height:1.5;color:#6E6168">${escapeHtml(footer)}</p>
${input.unsubscribeUrl ? `<p style="margin:0;font-size:16px"><a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#6B3E5E">${escapeHtml(unsubscribe)}</a></p>` : ""}
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    ...paragraphs,
    `${cta}: ${input.ctaUrl}`,
    "",
    footer,
    ...(input.unsubscribeUrl ? [`${unsubscribe}: ${input.unsubscribeUrl}`] : []),
  ].join("\n\n");

  return { subject, preview, html, text };
}

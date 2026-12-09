import { beforeAll, describe, expect, it } from "vitest";
import { createOfferToken, readOfferToken, sign, verify } from "@/server/security/tokens";
import { dueRecoveryTemplate, isTrialReminderDue, RECOVERY_SEQUENCE } from "@/server/email/schedule";
import { MARKETING_TEMPLATES, renderEmail, type EmailTemplate } from "@/server/email/templates";
import { parseUtm, sanitizeProps } from "@/lib/analytics/events";
import { findEnglishWords, findForbiddenPhrases } from "@/lib/content/language-rules";

beforeAll(() => {
  process.env.APP_TOKEN_SECRET = "x".repeat(40);
});

const H = 3_600_000;

describe("ligações assinadas", () => {
  it("verifica a assinatura e recusa alterações", () => {
    const t = sign("unsubscribe", "s:abc");
    expect(verify("unsubscribe", "s:abc", t)).toBe(true);
    expect(verify("unsubscribe", "s:abd", t)).toBe(false);
    expect(verify("offer", "s:abc", t)).toBe(false);
    expect(verify("unsubscribe", "s:abc", "")).toBe(false);
  });

  it("a oferta expira e está ligada à sessão do quiz", () => {
    const now = Date.now();
    const token = createOfferToken("quiz-1", 48 * H, now);
    expect(readOfferToken("quiz-1", token, now + H)).not.toBeNull();
    expect(readOfferToken("quiz-2", token, now + H)).toBeNull();
    expect(readOfferToken("quiz-1", token, now + 49 * H)).toBeNull();
    expect(readOfferToken("quiz-1", "123.falso", now)).toBeNull();
  });
});

describe("calendário dos emails", () => {
  const captured = new Date("2026-12-01T10:00:00Z");
  it("cada email da sequência sai uma vez, no seu dia", () => {
    for (const { day, template } of RECOVERY_SEQUENCE) {
      expect(dueRecoveryTemplate(captured, new Date(captured.getTime() + day * 24 * H + 2 * H))).toBe(template);
    }
    expect(dueRecoveryTemplate(captured, new Date(captured.getTime() + 2 * 24 * H))).toBeNull();
    expect(dueRecoveryTemplate(captured, new Date(captured.getTime() + 12 * H))).toBeNull();
    expect(dueRecoveryTemplate(captured, new Date(captured.getTime() + 15 * 24 * H))).toBeNull();
  });

  it("o aviso do fim do período grátis sai cerca de 2 dias antes", () => {
    const end = new Date("2026-12-10T10:00:00Z");
    expect(isTrialReminderDue(end, new Date(end.getTime() - 48 * H))).toBe(true);
    expect(isTrialReminderDue(end, new Date(end.getTime() - 72 * H))).toBe(false);
    expect(isTrialReminderDue(end, new Date(end.getTime() - 12 * H))).toBe(false);
  });
});

describe("modelos de email", () => {
  const templates: EmailTemplate[] = [
    "plan_ready",
    "recovery_recipe",
    "recovery_myth",
    "recovery_nutritionist",
    "recovery_testimonial",
    "recovery_offer",
    "welcome",
    "trial_ending",
  ];
  const values = { recipe: "Sopa de legumes", minutes: 20, nutritionist: "Joana", credential: "Nutricionista", author: "Rosa", age: 54, date: "12 de dezembro", price: "39,99 €" };

  for (const locale of ["pt-PT", "pt-BR"] as const) {
    it(`${locale}: todos os modelos ficam completos, sem inglês nem expressões proibidas`, () => {
      for (const template of templates) {
        const email = renderEmail({
          locale,
          template,
          name: "Maria <b>",
          ctaUrl: "https://exemplo.pt/x?a=1&b=2",
          unsubscribeUrl: MARKETING_TEMPLATES.includes(template) ? "https://exemplo.pt/cancelar" : undefined,
          values,
        });
        expect(email.subject, template).not.toMatch(/[{}]/);
        expect(email.text, template).not.toMatch(/[{}]/);
        expect(email.html).toContain("Maria &lt;b&gt;");
        expect(email.html).not.toContain("Maria <b>");
        expect(email.html).toContain("a=1&amp;b=2");
        expect(findEnglishWords(email.text), template).toEqual([]);
        expect(findForbiddenPhrases(email.text), template).toEqual([]);
        if (MARKETING_TEMPLATES.includes(template)) expect(email.html).toContain("https://exemplo.pt/cancelar");
      }
    });
  }
});

describe("analítica", () => {
  it("nunca envia email, nome ou peso", () => {
    expect(sanitizeProps({ email: "a@b.pt", name: "Ana", weight_kg: 70, step: 3, note: "x@y.pt", goal: "more_energy" })).toEqual({
      step: 3,
      goal: "more_energy",
    });
  });

  it("lê as UTM guardadas e ignora o resto", () => {
    const raw = encodeURIComponent(JSON.stringify({ utm_source: "instagram", utm_campaign: "outono", outra: "x" }));
    expect(parseUtm(raw)).toEqual({ utm_source: "instagram", utm_campaign: "outono" });
    expect(parseUtm(JSON.stringify({ utm_source: "50%off" }))).toEqual({ utm_source: "50%off" });
    expect(parseUtm("lixo")).toEqual({});
  });
});

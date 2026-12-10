/** Eventos da secção 13. Nunca enviar nome, email ou outros dados identificáveis. */
export type AnalyticsEvent =
  | "landing_view"
  | "quiz_start"
  | `quiz_step_${number}`
  | "quiz_complete"
  | "email_captured"
  | "result_view"
  | "paywall_view"
  | "checkout_start"
  | "trial_start"
  | "subscription_start"
  | "subscription_cancel"
  | "app_install"
  | "onboarding_complete"
  | "checkin_done"
  | "meal_marked"
  | "meal_photo"
  | "workout_done"
  | "weekly_report_open"
  | "referral_sent"
  | "learn_article_open"
  | "ai_chat_message"
  | "ai_chat_feedback"
  | "ai_swap_proposed"
  | "ai_swap_accepted"
  | "ai_limit_reached"
  | "ai_refusal"
  | "ai_error";

export const UTM_COOKIE = "np_utm";
export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

export function parseUtm(raw: string | undefined | null): Utm {
  if (!raw) return {};
  // No servidor o valor já vem descodificado; no browser (document.cookie) vem codificado.
  let parsed: unknown = null;
  for (const candidate of [raw, safeDecode(raw)]) {
    try {
      parsed = JSON.parse(candidate);
      break;
    } catch {
      // tenta a forma seguinte
    }
  }
  if (!parsed || typeof parsed !== "object") return {};
  const record = parsed as Record<string, unknown>;
  const out: Utm = {};
  for (const k of UTM_KEYS) if (typeof record[k] === "string") out[k] = (record[k] as string).slice(0, 100);
  return out;
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Propriedades proibidas em qualquer evento (defesa contra fugas de dados pessoais). */
const FORBIDDEN_PROPS = ["email", "name", "nome", "birth_date", "phone", "weight", "height"];

export function sanitizeProps(props: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    if (FORBIDDEN_PROPS.some((f) => k.toLowerCase().includes(f))) continue;
    if (typeof v === "string" && /@/.test(v)) continue;
    out[k] = v;
  }
  return out;
}

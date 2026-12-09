import { z } from "zod";
import { isAdult, parseIsoDate } from "@/lib/age";

/** As mensagens são chaves de tradução (Auth.errors.*), nunca texto. */
export const emailSchema = z.string().trim().toLowerCase().email("emailInvalid");
export const passwordSchema = z.string().min(8, "passwordShort").max(72, "passwordShort");

export const birthDateSchema = z
  .string()
  .refine((v) => parseIsoDate(v) !== null, "birthDateInvalid")
  .refine((v) => {
    const d = parseIsoDate(v);
    return d === null || d.getFullYear() >= 1900;
  }, "birthDateInvalid")
  .refine((v) => {
    const d = parseIsoDate(v);
    return d === null || isAdult(d);
  }, "underAge");

export const nameSchema = z.string().trim().min(1, "nameRequired").max(60, "nameRequired");

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, "invalidCredentials") });

export const signUpSchema = z.object({
  name: nameSchema,
  birthDate: birthDateSchema,
  email: emailSchema,
  password: passwordSchema,
  terms: z.literal("on", { error: "termsRequired" }),
});

export const completeProfileSchema = z.object({ name: nameSchema, birthDate: birthDateSchema });

export type AuthErrorKey =
  | "generic"
  | "notConfigured"
  | "invalidCredentials"
  | "emailInvalid"
  | "passwordShort"
  | "nameRequired"
  | "birthDateInvalid"
  | "underAge"
  | "termsRequired"
  | "emailTaken"
  | "rateLimited"
  | "linkExpired";

export function firstIssue(error: z.ZodError): AuthErrorKey {
  return (error.issues[0]?.message as AuthErrorKey) ?? "generic";
}

/** Traduz os códigos de erro do Supabase Auth para as nossas mensagens. */
export function mapAuthError(code: string | undefined): AuthErrorKey {
  switch (code) {
    case "invalid_credentials":
    case "email_not_confirmed":
      return "invalidCredentials";
    case "user_already_exists":
    case "email_exists":
      return "emailTaken";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "rateLimited";
    case "email_address_invalid":
      return "emailInvalid";
    case "weak_password":
      return "passwordShort";
    case "otp_expired":
    case "flow_state_expired":
      return "linkExpired";
    default:
      return "generic";
  }
}

/** Só caminhos internos (evita redirecionamentos para outros sites). */
export function safeNextPath(value: unknown, fallback = "/hoje"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}

export const TERMS_VERSION = "2026-12-v1";

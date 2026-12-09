import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const s = process.env.APP_TOKEN_SECRET;
  if (!s || s.length < 32) throw new Error("APP_TOKEN_SECRET em falta (mínimo 32 caracteres).");
  return s;
}

export function hasTokenSecret() {
  const s = process.env.APP_TOKEN_SECRET;
  return Boolean(s && s.length >= 32);
}

/** Assinatura curta para ligações nos emails (cancelar emails, oferta com prazo). */
export function sign(purpose: string, payload: string) {
  return createHmac("sha256", secret()).update(`${purpose}:${payload}`).digest("base64url").slice(0, 32);
}

export function verify(purpose: string, payload: string, signature: string) {
  if (!hasTokenSecret()) return false;
  const expected = Buffer.from(sign(purpose, payload));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Oferta com prazo: "<expira em ms>.<assinatura>" ligada à sessão do quiz. */
export function createOfferToken(quizSessionId: string, validForMs: number, now = Date.now()) {
  const exp = now + validForMs;
  return `${exp}.${sign("offer", `${quizSessionId}.${exp}`)}`;
}

export function readOfferToken(quizSessionId: string, token: string | undefined | null, now = Date.now()) {
  if (!token) return null;
  const [expRaw, sig] = token.split(".");
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || !sig || exp < now) return null;
  return verify("offer", `${quizSessionId}.${exp}`, sig) ? { expiresAt: new Date(exp) } : null;
}

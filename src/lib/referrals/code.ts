/** Convidar uma amiga: códigos curtos, fáceis de ditar (sem 0/O nem 1/I). */

export const REFERRAL_COOKIE = "np_ref";
/** A amiga começa com 1 mês grátis em vez do período experimental normal. */
export const REFERRAL_TRIAL_DAYS = 30;
export const REFERRAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeReferralCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9]{6,12}$/.test(code) ? code : null;
}

/** Máximo de meses grátis que uma pessoa pode ganhar com convites. */
export function maxReferralRewards(): number {
  const n = Number(process.env.REFERRAL_MAX_REWARDS);
  return Number.isInteger(n) && n >= 0 ? n : 12;
}

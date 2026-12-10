import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { REFERRAL_COOKIE, normalizeReferralCode } from "@/lib/referrals/code";

/** Guarda o código do convite (30 dias) e segue para o quiz. O pagamento volta a validá-lo. */
export function GET(request: NextRequest) {
  const code = normalizeReferralCode(request.nextUrl.searchParams.get("c"));
  const locale = request.nextUrl.searchParams.get("locale");
  const prefix = locale && locale !== routing.defaultLocale && (routing.locales as readonly string[]).includes(locale) ? `/${locale}` : "";
  const response = NextResponse.redirect(new URL(`${prefix}/quiz`, request.nextUrl.origin));
  if (code) {
    response.cookies.set(REFERRAL_COOKIE, code, { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/" });
  }
  return response;
}

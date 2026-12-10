import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/schemas";
import { isSupabaseConfigured } from "@/lib/env";
import { localeFromPath, localePrefix } from "@/i18n/locales";

/**
 * Regresso dos emails (confirmação, ligação para entrar, recuperar palavra-passe)
 * e do login social. Troca o código por uma sessão e segue para `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const prefix = localePrefix(localeFromPath(next));
  const signIn = (error: string) => NextResponse.redirect(new URL(`${prefix}/entrar?erro=${error}`, origin));
  if (!isSupabaseConfigured()) return signIn("notConfigured");

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (!ok) return signIn("linkExpired");
  return NextResponse.redirect(new URL(next, origin));
}

import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { provisionCheckout } from "@/server/billing/provision";
import { isStripeConfigured } from "@/server/billing/stripe";

/** Tempo máximo entre o pagamento e o login automático. */
const AUTO_LOGIN_WINDOW_MS = 60 * 60 * 1000;

/**
 * Regresso do Stripe depois de pagar: garante a conta e, se ela foi criada agora por este
 * pagamento, inicia a sessão automaticamente (uma única vez). Depois mostra "Bem-vinda!".
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const locale = routing.locales.find((l) => l === searchParams.get("locale")) ?? routing.defaultLocale;
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  const sessionId = searchParams.get("session_id") ?? "";
  const welcome = (status: "ok" | "login" | "pending") => NextResponse.redirect(new URL(`${prefix}/bem-vinda?estado=${status}`, origin));

  if (!isStripeConfigured() || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return welcome("pending");

  try {
    const result = await provisionCheckout(sessionId);
    const supabase = await createClient();
    const { data: current } = await supabase.auth.getUser();
    if (current.user?.id === result.userId) return welcome("ok");

    const createdRecently = Date.now() - result.subscription.created * 1000 < AUTO_LOGIN_WINDOW_MS;
    if (!result.accountCreatedAtCheckout || !result.quizSessionId || !createdRecently) return welcome("login");

    // Reclamar o login automático (só uma vez por pagamento).
    const db = createServiceClient();
    const { data: claimed } = await db
      .from("quiz_sessions")
      .update({ auto_login_used_at: new Date().toISOString() })
      .eq("id", result.quizSessionId)
      .eq("checkout_session_id", sessionId)
      .is("auto_login_used_at", null)
      .select("id")
      .maybeSingle();
    if (!claimed) return welcome("login");

    const { data: link } = await db.auth.admin.generateLink({ type: "magiclink", email: result.email });
    const tokenHash = link?.properties?.hashed_token;
    if (!tokenHash) return welcome("login");
    const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
    return welcome(error ? "login" : "ok");
  } catch (error) {
    console.error("[checkout] falha no regresso do pagamento", error);
    return welcome("pending");
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { CONSENT_VERSIONS } from "@/config/consents";
import { createServiceClient } from "@/lib/supabase/server";
import { canUseServerStorage, getQuizSession, isUuid } from "@/server/quiz/sessions";
import { verify } from "@/server/security/tokens";
import { asLocale, localePrefix } from "@/i18n/locales";

/** Deixar de receber emails de marketing. GET (ligação) e POST (um clique, cabeçalho List-Unsubscribe). */
async function handle(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const kind = q.get("s") ? "s" : "u";
  const id = q.get(kind) ?? "";
  const valid = isUuid(id) && verify("unsubscribe", `${kind}:${id}`, q.get("t") ?? "") && canUseServerStorage();

  let prefix = "";
  if (valid) {
    const db = createServiceClient();
    const now = new Date().toISOString();
    if (kind === "s") {
      const quiz = await getQuizSession(id);
      prefix = localePrefix(asLocale(quiz?.locale));
      await db.from("quiz_sessions").update({ unsubscribed_at: now }).eq("id", id);
      if (quiz?.user_id) await revokeMarketing(quiz.user_id);
    } else {
      await revokeMarketing(id);
    }
  }
  const target = new URL(`${prefix}/emails-cancelados${valid ? "" : "?invalido=1"}`, request.nextUrl.origin);
  return request.method === "POST" ? NextResponse.json({ ok: valid }) : NextResponse.redirect(target);
}

async function revokeMarketing(userId: string) {
  await createServiceClient()
    .from("consents")
    .insert({ user_id: userId, kind: "marketing", version: CONSENT_VERSIONS.marketing, granted: false });
}

export const GET = handle;
export const POST = handle;

import { NextResponse, type NextRequest } from "next/server";
import { createTranslator } from "next-intl";
import ptPT from "../../../../../messages/pt-PT.json";
import ptBR from "../../../../../messages/pt-BR.json";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { collectUserData } from "@/server/account/export";
import { buildDataExportPdf } from "@/lib/pdf/data-export";

export const dynamic = "force-dynamic";

const MESSAGES = { "pt-PT": ptPT, "pt-BR": ptBR } as const;
type Loose = (key: string, values?: Record<string, string | number>) => string;

/**
 * Exportar os meus dados (RGPD, art. 15.º e 20.º).
 * Por omissão um ficheiro JSON com tudo; com ?formato=pdf, o mesmo conteúdo pronto a ler.
 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "não configurado" }, { status: 503 });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "sem sessão" }, { status: 401 });

  const now = new Date();
  const data = await collectUserData(auth.user, supabase, createServiceClient(), now);
  const date = now.toISOString().slice(0, 10);
  const headers = { "cache-control": "no-store" };

  if (request.nextUrl.searchParams.get("formato") !== "pdf") {
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: { ...headers, "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="nutriphase-dados-${date}.json"` },
    });
  }

  const profile = (data.profiles as { locale?: string; timezone?: string }[])[0];
  const locale = profile?.locale === "pt-BR" ? "pt-BR" : "pt-PT";
  const m = MESSAGES[locale];
  const t = createTranslator({ locale, messages: m, namespace: "DataExport" }) as unknown as Loose;
  const sections = m.DataExport.section as Record<string, string>;
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: profile?.timezone ?? "Europe/Lisbon" }).format(now);

  const pdf = await buildDataExportPdf(data, {
    title: t("title"),
    intro: t("intro"),
    exportedAt: t("exportedAt", { date: when }),
    fieldsNote: t("fieldsNote"),
    account: t("account"),
    sectionTitle: (key) => sections[key] ?? sections.other,
    count: (count) => t("count", { count }),
    empty: t("empty"),
    truncated: (shown, total) => t("truncated", { shown, total }),
    page: (page, total) => t("page", { page, total }),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: { ...headers, "content-type": "application/pdf", "content-disposition": `attachment; filename="nutriphase-dados-${date}.pdf"` },
  });
}

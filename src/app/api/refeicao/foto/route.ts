import { NextResponse } from "next/server";
import { aiAccess } from "@/server/ai/access";
import { analyzeMealPhoto } from "@/server/ai/meal-photo";
import { getAppProfile } from "@/server/app/profile";
import { asLocale } from "@/i18n/locales";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_BYTES = 5 * 1024 * 1024;

/** Fotografia de uma refeição → estimativa (nada é gravado aqui; ela confirma primeiro). */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("foto");
  if (!(file instanceof File) || !TYPES.includes(file.type as never) || file.size > MAX_BYTES || file.size === 0) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const access = await aiAccess("meal_photo");
  if (!access.ok) {
    const status = access.reason === "signed_out" ? 401 : access.reason === "limit" || access.reason === "budget" ? 429 : 403;
    return NextResponse.json({ error: access.reason }, { status });
  }
  const profile = await getAppProfile();
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const result = await analyzeMealPhoto({
    userId: access.userId,
    locale: asLocale(profile?.locale),
    image: { data, mediaType: file.type as (typeof TYPES)[number] },
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
}

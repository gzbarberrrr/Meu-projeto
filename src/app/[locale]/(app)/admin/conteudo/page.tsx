import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { PublishContentForm } from "@/components/admin/publish-content-form";
import { getCurrentUser, isAdminUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { formatNumber } from "@/lib/format";
import { asLocale, pickLocalized } from "@/i18n/locales";
import { loadContentStatus } from "@/server/admin/content";

export async function generateMetadata() {
  const t = await getTranslations("Admin.content");
  return { title: t("title"), robots: { index: false } };
}

/** Biblioteca de receitas e treinos: o que falta rever e o botão para publicar depois da revisão. */
export default async function AdminContentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await getCurrentUser();
  if (!isAdminUser(user)) notFound();
  const t = await getTranslations("Admin.content");
  const status = isSupabaseConfigured() ? await loadContentStatus() : null;
  const n = (v: number) => formatNumber(v, locale);
  const loc = asLocale(locale);

  return (
    <>
      <Link href="/admin" className="font-semibold text-primary underline underline-offset-4">
        {t("back")}
      </Link>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="text-lg text-muted">{t("intro")}</p>
      {!status ? (
        <Card>
          <p>{t("empty")}</p>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-2">
            <p>{t("recipes", { drafts: n(status.recipes.drafts), published: n(status.recipes.published) })}</p>
            <p>{t("workouts", { drafts: n(status.workouts.drafts), published: n(status.workouts.published) })}</p>
          </Card>
          {status.recipes.drafts + status.workouts.drafts > 0 ? (
            <Card className="flex flex-col gap-4">
              <h2 className="text-2xl font-semibold">{t("publishTitle")}</h2>
              <p>{t("publishText")}</p>
              <PublishContentForm />
            </Card>
          ) : null}
          {status.draftRecipes.length ? (
            <section aria-labelledby="drafts" className="flex flex-col gap-3">
              <h2 id="drafts" className="text-2xl font-semibold">
                {t("draftsTitle")}
              </h2>
              <ul className="flex flex-col gap-2">
                {status.draftRecipes.map((r) => (
                  <li key={r.slug} className="flex items-center gap-3 rounded-2xl bg-surface p-3">
                    {r.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.image_url} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                    ) : null}
                    <div>
                      <p className="font-semibold">{pickLocalized(r.title, loc) ?? r.title["pt-PT"]}</p>
                      <p className="text-muted">{t("macros", { kcal: n(r.kcal), protein: n(Number(r.protein_g)) })}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </>
  );
}

import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Clock, Users } from "lucide-react";
import { Link, redirect } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { formatDecimal, formatNumber } from "@/lib/format";
import { getAppProfile } from "@/server/app/profile";
import { getRecipe } from "@/server/plans/pages";
import type { Locale } from "@/i18n/routing";

/** Receita: ingredientes na versão da região dela, preparação passo a passo e valores por dose. */
export default async function RecipePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const loc = locale as Locale;
  const profile = await getAppProfile();
  if (!profile) redirect({ href: "/entrar", locale });
  const recipe = await getRecipe(slug, loc, profile!.country === "BR" ? "BR" : "PT");
  if (!recipe) notFound();
  const t = await getTranslations("Recipe");
  const te = await getTranslations("Eat");
  const ts = await getTranslations("Shopping");
  const n = (v: number) => formatNumber(v, loc);
  const unit = (u: string) => (ts.has(`unit.${u}`) ? ts(`unit.${u}`) : u);

  return (
    <>
      <Link href="/comer" className="inline-flex min-h-touch items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" aria-hidden /> {t("back")}
      </Link>
      <article className="flex flex-col gap-6">
        {recipe.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={recipe.imageUrl} alt="" className="aspect-[16/9] w-full rounded-2xl object-cover" />
        ) : null}
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold">{recipe.title}</h1>
          {recipe.summary ? <p className="text-lg">{recipe.summary}</p> : null}
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <span className="inline-flex items-center gap-2">
              <Clock className="size-5" aria-hidden /> {t("prep", { minutes: recipe.prepMinutes })}
            </span>
            <span className="inline-flex items-center gap-2">
              <Users className="size-5" aria-hidden /> {t("servings", { count: recipe.servings })}
            </span>
          </p>
          {recipe.benefits.length ? (
            <ul className="flex flex-wrap gap-2" aria-label={te("benefitsLabel")}>
              {recipe.benefits.map((b) => (
                <li key={b} className="rounded-full bg-secondary/15 px-3 py-1 text-secondary-ink">
                  {te(`benefit.${b}`)}
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        {recipe.portions ? (
          <Card className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold">{t("portions")}</h2>
            <p>{recipe.portions}</p>
          </Card>
        ) : null}

        <section aria-labelledby="ing" className="flex flex-col gap-3">
          <h2 id="ing" className="text-2xl font-semibold">
            {t("ingredients")}
          </h2>
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface">
            {recipe.ingredients.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-4 px-4 py-3">
                <span>{i.name}</span>
                <span className="text-muted">{i.quantity == null ? ts("toTaste") : `${formatDecimal(i.quantity, loc)}${i.unit ? ` ${unit(i.unit)}` : ""}`}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps" className="flex flex-col gap-3">
          <h2 id="steps" className="text-2xl font-semibold">
            {t("steps")}
          </h2>
          {recipe.steps.length ? (
            <ol className="flex flex-col gap-3">
              {recipe.steps.map((s, idx) => (
                <li key={idx} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground" aria-hidden>
                    {idx + 1}
                  </span>
                  <p className="pt-1">{s}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p>{t("noSteps")}</p>
          )}
        </section>

        <section aria-labelledby="nut" className="flex flex-col gap-3">
          <h2 id="nut" className="text-2xl font-semibold">
            {t("nutrition")}
          </h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ...(profile!.hide_calories ? [] : [["kcal", `${n(recipe.kcal)} kcal`]]),
              ["protein", `${n(recipe.proteinG)} g`],
              ["carbs", `${n(recipe.carbsG)} g`],
              ["fat", `${n(recipe.fatG)} g`],
              ["fiber", `${n(recipe.fiberG)} g`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border bg-surface p-3">
                <dt className="text-muted">{t(k)}</dt>
                <dd className="text-lg font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </>
  );
}

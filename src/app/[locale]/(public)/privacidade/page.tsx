import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Legal");
  return { title: t("privacyTitle") };
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Legal");
  const points = t.raw("privacyPoints") as string[];
  return (
    <article className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">{t("privacyTitle")}</h1>
      <p className="rounded-lg border-2 border-warning bg-surface p-4 text-warning-ink">{t("draftNotice")}</p>
      <ul className="list-disc space-y-3 pl-6">
        {points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </article>
  );
}

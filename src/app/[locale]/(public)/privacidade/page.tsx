import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Legal");
  return { title: t("privacyTitle") };
}

interface Section {
  title: string;
  items: string[];
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Legal");
  const sections = t.raw("privacySections") as Section[];
  const email = process.env.PRIVACY_EMAIL?.trim();
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">{t("privacyTitle")}</h1>
        <p className="rounded-lg border-2 border-warning bg-surface p-4 text-warning-ink">{t("draftNotice")}</p>
        <p className="text-xl">{t("privacyIntro")}</p>
      </header>
      {sections.map((s, i) => (
        <section key={s.title} className="flex flex-col gap-3" aria-labelledby={`privacidade-${i}`}>
          <h2 id={`privacidade-${i}`} className="text-2xl font-semibold">
            {s.title}
          </h2>
          <ul className="list-disc space-y-2 pl-6">
            {s.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {i === 0 ? (
            <p>
              {email
                ? t.rich("privacyContact", {
                    email,
                    link: (chunks) => (
                      <a href={`mailto:${email}`} className="font-semibold text-primary underline underline-offset-4">
                        {chunks}
                      </a>
                    ),
                  })
                : t("privacyContactPending")}
            </p>
          ) : null}
        </section>
      ))}
    </article>
  );
}

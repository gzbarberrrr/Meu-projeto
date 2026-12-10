import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { BatteryLow, Flame, HeartPulse, Moon, Scale, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { getNutritionist, testimonials } from "@/config/site";
import { getPrices, TRIAL_DAYS } from "@/config/pricing";
import { formatMoney } from "@/lib/format";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing, type Locale } from "@/i18n/routing";

const FAMILIAR = [
  { key: "belly", Icon: Scale },
  { key: "sleep", Icon: Moon },
  { key: "energy", Icon: BatteryLow },
  { key: "hot", Icon: Flame },
  { key: "mood", Icon: Sparkles },
  { key: "joints", Icon: HeartPulse },
] as const;

interface HomeMessages {
  why: string[];
  how: { title: string; text: string }[];
  faq: { q: string; a: string }[];
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  // Caminhos com ponto (ex.: /algo.txt) chegam aqui sem passar pelo proxy.
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const home = ((await getMessages()) as unknown as { Home: HomeMessages }).Home;
  const loc = locale as Locale;
  const nutritionist = getNutritionist();
  const prices = getPrices(loc);
  const faqValues = {
    trialDays: TRIAL_DAYS,
    annual: formatMoney(prices.annual.amountCents, prices.annual.currency, loc),
    monthly: formatMoney(prices.monthly.amountCents, prices.monthly.currency, loc),
  };
  const faq = home.faq.map((_, i) => ({ q: t(`faq.${i}.q`), a: t(`faq.${i}.a`, faqValues) }));
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  const cta = (
    <Button asChild size="lg" className="w-full sm:w-auto">
      <Link href="/quiz">{t("cta")}</Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-16">
      <TrackOnMount event="landing_view" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />

      <section className="flex flex-col gap-5 pt-2" aria-labelledby="hero-title">
        <p className="font-semibold text-secondary-ink">{t("eyebrow")}</p>
        <h1 id="hero-title" className="text-4xl font-semibold text-primary sm:text-5xl">
          {t("title")}
        </h1>
        <p className="text-xl">{t("promise")}</p>
        {nutritionist ? (
          <p className="text-muted" data-testid="validated-by">
            {t("validatedBy", { name: nutritionist.name, credential: nutritionist.credential })}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          {cta}
          <p className="text-muted">{t("quizNote")}</p>
        </div>
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="familiar-title">
        <h2 id="familiar-title" className="text-3xl font-semibold">
          {t("familiarTitle")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FAMILIAR.map(({ key, Icon }) => (
            <li key={key}>
              <Card className="flex h-full gap-4">
                <Icon className="mt-1 size-7 shrink-0 text-secondary-ink" aria-hidden />
                <div>
                  <h3 className="text-lg font-semibold">{t(`familiar.${key}.title`)}</h3>
                  <p>{t(`familiar.${key}.text`)}</p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="why-title">
        <h2 id="why-title" className="text-3xl font-semibold">
          {t("whyTitle")}
        </h2>
        {home.why.map((_, i) => (
          <p key={i}>{t(`why.${i}`)}</p>
        ))}
      </section>

      <section className="flex flex-col gap-5" aria-labelledby="how-title">
        <h2 id="how-title" className="text-3xl font-semibold">
          {t("howTitle")}
        </h2>
        <ol className="flex flex-col gap-4">
          {home.how.map((_, i) => (
            <li key={i} className="flex gap-4">
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{t(`how.${i}.title`)}</h3>
                <p>{t(`how.${i}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {nutritionist?.story ? (
        <section className="flex flex-col gap-4" aria-labelledby="nutri-title">
          <h2 id="nutri-title" className="text-3xl font-semibold">
            {t("nutritionistTitle")}
          </h2>
          <Card className="flex flex-col gap-3">
            {nutritionist.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nutritionist.photoUrl} alt={nutritionist.name} className="size-24 rounded-full object-cover" />
            ) : null}
            <p className="font-semibold">
              {nutritionist.name}, {nutritionist.credential}
            </p>
            <p>{nutritionist.story[loc]}</p>
            {nutritionist.quote ? <blockquote className="border-l-4 border-primary pl-4 italic">{nutritionist.quote[loc]}</blockquote> : null}
          </Card>
        </section>
      ) : null}

      {testimonials.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="testimonials-title">
          <h2 id="testimonials-title" className="text-3xl font-semibold">
            {t("testimonialsTitle")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {testimonials.map((item) => (
              <li key={item.author}>
                <Card className="flex h-full flex-col gap-2">
                  <blockquote>{item.text[loc]}</blockquote>
                  <p className="font-semibold">
                    {item.author}, {t("testimonialAge", { age: item.age })}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-4" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-3xl font-semibold">
          {t("faqTitle")}
        </h2>
        <div className="flex flex-col gap-3">
          {faq.map((f) => (
            <details key={f.q} className="rounded-2xl border border-border bg-surface px-5">
              <summary className="flex min-h-touch cursor-pointer items-center py-3 text-lg font-semibold">{f.q}</summary>
              <p className="pb-4">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-primary/5 p-6" aria-labelledby="final-title">
        <h2 id="final-title" className="text-3xl font-semibold">
          {t("finalTitle")}
        </h2>
        <p>{t("finalText")}</p>
        {cta}
      </section>
    </div>
  );
}

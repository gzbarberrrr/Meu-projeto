import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrackOnMount } from "@/components/analytics/track-on-mount";
import { EatScreen, FeelScreen, MoveScreen, Phone, TodayScreen } from "@/components/landing/phone-screens";
import { getNutritionist, testimonials } from "@/config/site";

const FEATURES = [
  { key: "eat", Screen: EatScreen },
  { key: "move", Screen: MoveScreen },
  { key: "feel", Screen: FeelScreen },
] as const;

/**
 * Página curta: uma promessa, três imagens da app e o botão para o quiz.
 * Quem chega de um anúncio percebe em segundos o que é e começa.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  // Caminhos com ponto (ex.: /algo.txt) chegam aqui sem passar pelo proxy.
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const loc = locale as Locale;
  const nutritionist = getNutritionist();
  const localTestimonials = testimonials.filter((item) => item.text[loc]);
  const cta = (
    <Button asChild size="lg" className="w-full rounded-full px-8 sm:w-auto">
      <Link href="/quiz">
        {t("cta")}
        <ArrowRight aria-hidden />
      </Link>
    </Button>
  );

  return (
    <div className="flex flex-col gap-20">
      <TrackOnMount event="landing_view" />

      <section className="grid items-center gap-10 md:grid-cols-[1fr_auto]" aria-labelledby="hero-title">
        <div className="flex flex-col gap-6">
          <p className="w-fit rounded-full bg-secondary/15 px-4 py-1 font-semibold text-secondary-ink">{t("eyebrow")}</p>
          <h1 id="hero-title" className="font-serif text-5xl font-semibold leading-[1.05] text-primary sm:text-6xl">
            {t("title")}
          </h1>
          <p className="max-w-xl text-xl">{t("promise")}</p>
          {nutritionist ? (
            <p className="text-muted" data-testid="validated-by">
              {t("validatedBy", { name: nutritionist.name, credential: nutritionist.credential })}
            </p>
          ) : null}
          <div className="flex flex-col gap-3">
            {cta}
            <p className="text-muted">{t("quizNote")}</p>
          </div>
        </div>
        <div className="relative mx-auto">
          <div aria-hidden className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-br from-secondary/30 via-primary/15 to-transparent blur-2xl" />
          <Phone label={t("mock.label", { screen: t("mock.today.name") })} className="rotate-2">
            <TodayScreen />
          </Phone>
        </div>
      </section>

      <section className="flex flex-col gap-10" aria-labelledby="features-title">
        <h2 id="features-title" className="text-center font-serif text-3xl font-semibold sm:text-4xl">
          {t("featuresTitle")}
        </h2>
        <ul className="grid gap-12 md:grid-cols-3 md:gap-6">
          {FEATURES.map(({ key, Screen }) => (
            <li key={key} className="flex flex-col items-center gap-5 text-center">
              <Phone label={t("mock.label", { screen: t(`mock.${key}.title`) })} className="scale-95">
                <Screen />
              </Phone>
              <div>
                <h3 className="text-xl font-semibold">{t(`features.${key}.title`)}</h3>
                <p className="text-muted">{t(`features.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {nutritionist?.story?.[loc] ? (
        <section className="mx-auto flex max-w-3xl flex-col gap-4" aria-labelledby="nutri-title">
          <h2 id="nutri-title" className="font-serif text-3xl font-semibold">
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
            {nutritionist.quote?.[loc] ? <blockquote className="border-l-4 border-primary pl-4 italic">{nutritionist.quote[loc]}</blockquote> : null}
          </Card>
        </section>
      ) : null}

      {localTestimonials.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="testimonials-title">
          <h2 id="testimonials-title" className="font-serif text-3xl font-semibold">
            {t("testimonialsTitle")}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {localTestimonials.map((item) => (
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

      <section className="flex flex-col items-center gap-5 rounded-[2rem] bg-primary px-6 py-12 text-center text-primary-foreground" aria-labelledby="final-title">
        <h2 id="final-title" className="font-serif text-3xl font-semibold sm:text-4xl">
          {t("finalTitle")}
        </h2>
        <p className="max-w-lg text-lg">{t("finalText")}</p>
        <Button asChild size="lg" variant="outline" className="w-full rounded-full border-surface px-8 sm:w-auto">
          <Link href="/quiz">
            {t("cta")}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
      </section>
    </div>
  );
}

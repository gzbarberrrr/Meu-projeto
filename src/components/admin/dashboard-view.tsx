import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/card";
import { formatDecimal, formatIsoDate, formatMoney, formatNumber } from "@/lib/format";
import type { Tally } from "@/lib/admin/stats";
import { PERIODS, type Dashboard } from "@/server/admin/dashboard";

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-3 w-full rounded-full bg-border" aria-hidden>
      <div className="h-3 rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      <Card className="flex flex-col gap-4">{children}</Card>
    </section>
  );
}

function TallyList({ items, labelOf, locale, emptyText }: { items: Tally[]; labelOf: (key: string) => string; locale: string; emptyText: string }) {
  if (!items.length) return <p className="text-muted">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.slice(0, 12).map((it) => (
        <li key={it.key} className="flex flex-col gap-1">
          <div className="flex justify-between gap-3">
            <span>{labelOf(it.key)}</span>
            <span className="font-semibold">
              {formatNumber(it.count, locale)} · {formatDecimal(it.pct, locale)}%
            </span>
          </div>
          <Bar pct={it.pct} />
        </li>
      ))}
    </ul>
  );
}

/** Vista do painel (só números agregados). */
export async function DashboardView({ d, locale }: { d: Dashboard; locale: string }) {
  const t = await getTranslations("Admin");
  const tq = await getTranslations("Quiz");
  const tm = await getTranslations("Me");
  const days = d.days;
  const n = (v: number) => formatNumber(v, locale);
  const p = (v: number) => formatDecimal(v, locale);

  const label = (group: string, key: string) => {
    const candidates: Record<string, string> = {
      symptoms: `symptom.${key}`,
      mainSymptom: `symptom.${key}`,
      phase: `phase.${key}`,
    };
    const meKeys: Record<string, string> = {
      goal: `goals.${key}`,
      hrt: `hrtOptions.${key}`,
      activity: `activityOptions.${key}`,
      restrictions: `restrictionOptions.${key}`,
      cooking: `cookingOptions.${key}`,
    };
    if (group === "age") return t("ageBand", { band: key });
    if (candidates[group] && tq.has(candidates[group])) return tq(candidates[group]);
    if (meKeys[group] && tm.has(meKeys[group])) return tm(meKeys[group]);
    return key;
  };

  const groups = ["phase", "goal", "hrt", "age", "activity", "restrictions", "cooking"] as const;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
        <Link href="/admin/conteudo" className="w-fit font-semibold text-primary underline underline-offset-4">
          {t("content.link")}
        </Link>
        <nav aria-label={t("period")} className="flex flex-wrap gap-2">
          {PERIODS.map((pd) => (
            <Link
              key={pd}
              href={`/admin?dias=${pd}`}
              aria-current={pd === days ? "page" : undefined}
              className={`inline-flex min-h-touch items-center rounded-full border-2 px-4 font-semibold ${pd === days ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
            >
              {t("days", { n: pd })}
            </Link>
          ))}
        </nav>
      </header>

      <Section id="adm-funnel" title={t("funnelTitle")}>
        <ol className="flex flex-col gap-4">
          {d.funnel.map((s) => (
            <li key={s.key} className="flex flex-col gap-1">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{t(`funnelStep.${s.key}`)}</span>
                <span className="font-semibold">{n(s.count)}</span>
              </div>
              <Bar pct={s.ofStart} />
              <span className="text-muted">
                {t("ofStart", { pct: p(s.ofStart) })}
                {s.key !== "started" ? ` · ${t("ofPrevious", { pct: p(s.ofPrevious) })}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="adm-trial" title={t("trialTitle")}>
        <p>{d.trial.ended ? t("trialText", { paid: n(d.trial.paid), ended: n(d.trial.ended), rate: p(d.trial.rate) }) : t("trialEmpty")}</p>
        {d.trial.ended ? <Bar pct={d.trial.rate} /> : null}
      </Section>

      <Section id="adm-retention" title={t("retentionTitle")}>
        <p className="text-muted">{t("retentionIntro")}</p>
        {d.retention.length ? (
          // Com o teclado também se desliza a tabela; a coluna da coorte fica fixa à esquerda.
          <div className="overflow-x-auto rounded-lg focus-visible:outline-2 focus-visible:outline-primary" tabIndex={0} role="region" aria-label={t("retentionTitle")}>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 bg-surface p-2">{t("cohort")}</th>
                  <th scope="col" className="p-2">{t("size")}</th>
                  {d.retention[0].weeks.map((_, i) => (
                    <th key={i} scope="col" className="p-2 whitespace-nowrap">
                      {t("weekN", { n: i })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.retention.map((c) => (
                  <tr key={c.cohort} className="border-t border-border">
                    <th scope="row" className="sticky left-0 z-10 bg-surface p-2 font-normal whitespace-nowrap">{formatIsoDate(c.cohort.slice(0, 10), locale)}</th>
                    <td className="p-2">{n(c.size)}</td>
                    {c.weeks.map((w, i) => (
                      <td key={i} className="p-2" style={w != null ? { backgroundColor: `color-mix(in srgb, var(--color-primary) ${Math.round(w * 0.3)}%, transparent)` } : undefined}>
                        {w == null ? "–" : `${p(w)}%`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted">{t("retentionEmpty")}</p>
        )}
      </Section>

      <Section id="adm-symptoms" title={t("group.symptoms")}>
        <p className="text-muted">{t("answersBase", { n: n(d.answers.total) })}</p>
        <TallyList items={d.answers.symptoms} labelOf={(k) => label("symptoms", k)} locale={locale} emptyText={t("empty")} />
        <h3 className="text-xl font-semibold">{t("group.mainSymptom")}</h3>
        <TallyList items={d.answers.mainSymptom} labelOf={(k) => label("mainSymptom", k)} locale={locale} emptyText={t("empty")} />
      </Section>

      <Section id="adm-answers" title={t("answersTitle")}>
        {groups.map((g) => (
          <div key={g} className="flex flex-col gap-3">
            <h3 className="text-xl font-semibold">{t(`group.${g}`)}</h3>
            <TallyList items={d.answers[g]} labelOf={(k) => label(g, k)} locale={locale} emptyText={t("empty")} />
          </div>
        ))}
      </Section>

      <Section id="adm-sources" title={t("sourcesTitle")}>
        {d.sources.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" className="p-2">{t("source")}</th>
                  <th scope="col" className="p-2">{t("sessions")}</th>
                  <th scope="col" className="p-2">{t("converted")}</th>
                  <th scope="col" className="p-2">{t("rate")}</th>
                </tr>
              </thead>
              <tbody>
                {d.sources.slice(0, 20).map((s) => (
                  <tr key={s.source} className="border-t border-border">
                    <th scope="row" className="p-2 font-normal">{s.source || t("direct")}</th>
                    <td className="p-2">{n(s.sessions)}</td>
                    <td className="p-2">{n(s.converted)}</td>
                    <td className="p-2">{p(s.rate)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted">{t("empty")}</p>
        )}
      </Section>

      <Section id="adm-ai" title={t("aiTitle")}>
        <p>
          {d.ai.spendUsd == null
            ? t("aiUnknown")
            : t("aiText", { spend: formatMoney(Math.round(d.ai.spendUsd * 100), "USD", locale), budget: formatMoney(Math.round(d.ai.budgetUsd * 100), "USD", locale) })}
        </p>
        {d.ai.spendUsd != null ? <Bar pct={(d.ai.spendUsd / d.ai.budgetUsd) * 100} /> : null}
      </Section>
    </div>
  );
}

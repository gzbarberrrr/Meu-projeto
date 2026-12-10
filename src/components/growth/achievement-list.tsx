import { getTranslations } from "next-intl/server";
import { Award, Circle } from "lucide-react";
import { formatIsoDate } from "@/lib/format";
import type { AchievementView } from "@/server/achievements";

/** Lista das conquistas: as ganhas com a data, as outras sem pressão. */
export async function AchievementList({ items, locale }: { items: AchievementView[]; locale: string }) {
  const t = await getTranslations("Achievements");
  const earned = items.filter((a) => a.earnedAt).length;
  return (
    <>
      <p>{t("intro")}</p>
      <p className="font-semibold">{t("count", { earned, total: items.length })}</p>
      <ul className="flex flex-col gap-4">
        {items.map((a) => (
          <li key={a.id} className="flex items-start gap-3">
            {a.earnedAt ? (
              <Award className="mt-0.5 size-7 shrink-0 text-primary" aria-hidden />
            ) : (
              <Circle className="mt-0.5 size-7 shrink-0 text-muted" aria-hidden />
            )}
            <div className="flex flex-col">
              <span className={a.earnedAt ? "font-semibold" : "font-semibold text-muted"}>{a.title}</span>
              <span className="text-muted">{a.description}</span>
              <span className="text-muted">{a.earnedAt ? t("earnedOn", { date: formatIsoDate(a.earnedAt.slice(0, 10), locale) }) : t("notYet")}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

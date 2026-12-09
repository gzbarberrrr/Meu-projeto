"use client";

import { useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Camera, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { track } from "@/lib/analytics/client";
import { MEAL_LOG_TYPES, mealTotals, type FoodItem, type MealEstimate } from "@/lib/ai/meal-estimate";
import { searchRecipesForLog, type RecipeForLog } from "@/server/app/meals";
import { cn } from "@/lib/utils";

/** Lado maior recomendado para imagens enviadas ao Claude. */
const MAX_SIDE = 1568;

/** Reduz a fotografia no navegador (JPEG, lado maior 1568 px) antes de a enviar. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.85));
}

type Row = { name: string; portion: string; grams: string; kcal: string; proteinG: string; carbsG: string; fatG: string };
const toRow = (f: Partial<FoodItem>): Row => ({
  name: f.name ?? "",
  portion: f.portion ?? "",
  grams: f.grams == null ? "" : String(f.grams),
  kcal: f.kcal == null ? "" : String(f.kcal),
  proteinG: f.proteinG == null ? "" : String(f.proteinG),
  carbsG: f.carbsG == null ? "" : String(f.carbsG),
  fatG: f.fatG == null ? "" : String(f.fatG),
});
const num = (s: string) => {
  const v = Number(s.replace(",", "."));
  return s.trim() === "" || !Number.isFinite(v) || v < 0 ? null : v;
};
const fromRow = (r: Row): FoodItem => ({
  name: r.name.trim(),
  portion: r.portion.trim(),
  grams: num(r.grams),
  kcal: num(r.kcal),
  proteinG: num(r.proteinG),
  carbsG: num(r.carbsG),
  fatG: num(r.fatG),
});

export function MealLogger({ today, photoAvailable, hideCalories }: { today: string; photoAvailable: boolean; hideCalories: boolean }) {
  const t = useTranslations("MealLog");
  const tm = useTranslations("DayPlan.meal");
  const locale = useLocale();
  const [tab, setTab] = useState<"photo" | "manual">(photoAvailable ? "photo" : "manual");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [estimate, setEstimate] = useState<MealEstimate | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [mealType, setMealType] = useState<string>("");
  const [keepPhoto, setKeepPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, startSaving] = useTransition();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RecipeForLog[] | null>(null);
  const [searching, startSearch] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const fmt = (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(v);

  const reset = () => {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
    setEstimate(null);
    setRows([]);
    setKeepPhoto(false);
    setError(null);
    setSaved(false);
    setResults(null);
    setQuery("");
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setEstimate(null);
    try {
      const blob = await compress(file);
      if (photo) URL.revokeObjectURL(photo.url);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError(t("errors.invalid"));
    }
  }

  async function analyze() {
    if (!photo) return;
    setAnalyzing(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("foto", new File([photo.blob], "refeicao.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/refeicao/foto", { method: "POST", body: form });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; estimate?: MealEstimate; reason?: string; error?: string };
      if (body.ok && body.estimate) {
        setEstimate(body.estimate);
        setRows(body.estimate.foods.map(toRow));
        track("meal_photo", { step: "estimated", confidence: body.estimate.confidence });
        return;
      }
      const reason = body.reason ?? body.error;
      if (reason === "limit") track("ai_limit_reached", { feature: "meal_photo" });
      setError(reason && ["not_food", "refusal", "unreadable", "invalid"].includes(reason) ? t(`errors.${reason}` as never) : res.status === 403 || res.status === 429 ? t("photoUnavailable") : t("errors.error"));
    } catch {
      setError(t("errors.error"));
    } finally {
      setAnalyzing(false);
    }
  }

  const foods = rows.map(fromRow).filter((f) => f.name);
  const totals = mealTotals(foods);
  const source = estimate ? "photo" : "manual";

  function save() {
    if (!foods.length) {
      setError(t("errors.noFoods"));
      return;
    }
    startSaving(async () => {
      const form = new FormData();
      form.append("dados", JSON.stringify({ date: today, mealType: mealType || null, source, foods }));
      if (source === "photo" && keepPhoto && photo) form.append("foto", new File([photo.blob], "refeicao.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/refeicao", { method: "POST", body: form }).catch(() => null);
      if (res?.ok) {
        setSaved(true);
        setError(null);
        track(source === "photo" ? "meal_photo" : "meal_marked", { step: "saved", source });
      } else setError(t("errors.server"));
    });
  }

  if (saved) {
    return (
      <section role="status" className="flex flex-col gap-4 rounded-xl border-2 border-primary bg-surface p-5">
        <p className="text-xl font-semibold">{t("saved")}</p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/comer">{t("backToEat")}</Link>
          </Button>
          <Button variant="outline" onClick={reset}>
            {t("logAnother")}
          </Button>
        </div>
      </section>
    );
  }

  const setRow = (i: number, key: keyof Row, value: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  const field = (i: number, key: keyof Row, label: string, opts: { numeric?: boolean; wide?: boolean } = {}) => (
    <label className={cn("flex flex-col gap-1", opts.wide && "col-span-2")}>
      <span className="text-base font-medium">{label}</span>
      <Input value={rows[i][key]} inputMode={opts.numeric ? "decimal" : undefined} onChange={(e) => setRow(i, key, e.target.value)} maxLength={opts.numeric ? 7 : 80} />
    </label>
  );

  const editor = (
    <div className="flex flex-col gap-4">
      {rows.map((r, i) => (
        <fieldset key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-4">
          <legend className="sr-only">{r.name || t("food")}</legend>
          {field(i, "name", t("food"), { wide: true })}
          {field(i, "portion", t("portion"))}
          {field(i, "grams", t("grams"), { numeric: true })}
          {!hideCalories ? field(i, "kcal", t("kcal"), { numeric: true }) : null}
          {field(i, "proteinG", t("protein"), { numeric: true })}
          {field(i, "carbsG", t("carbs"), { numeric: true })}
          {field(i, "fatG", t("fat"), { numeric: true })}
          <Button type="button" variant="ghost" className="col-span-2 w-fit" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
            <Trash2 aria-hidden /> {t("removeFood", { name: r.name || t("food") })}
          </Button>
        </fieldset>
      ))}
      <Button type="button" variant="outline" className="w-fit" onClick={() => setRows((rs) => [...rs, toRow({})])}>
        <Plus aria-hidden /> {t("addFood")}
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {photoAvailable ? (
        <div role="tablist" aria-label={t("title")} className="grid grid-cols-2 gap-2">
          {(["photo", "manual"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => {
                setTab(k);
                setError(null);
              }}
              className={cn("min-h-touch rounded-xl border-2 px-3 font-semibold", tab === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface")}
            >
              {k === "photo" ? t("tabPhoto") : t("tabManual")}
            </button>
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-primary/10 px-4 py-3">{t("photoUnavailable")}</p>
      )}

      {tab === "photo" && photoAvailable ? (
        <section className="flex flex-col gap-4">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" id="foto-refeicao" onChange={(e) => onFile(e.target.files?.[0])} />
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt="" className="max-h-80 w-full rounded-xl object-cover" />
          ) : null}
          {!estimate ? (
            <div className="flex flex-col gap-3">
              <Button type="button" variant={photo ? "outline" : "primary"} size="full" onClick={() => fileRef.current?.click()} disabled={analyzing}>
                <Camera aria-hidden /> {photo ? t("retake") : t("takePhoto")}
              </Button>
              <p className="text-muted">{t("photoHint")}</p>
              {photo ? (
                <Button type="button" size="full" onClick={analyze} disabled={analyzing}>
                  {analyzing ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden /> {t("analyzing")}
                    </>
                  ) : (
                    t("analyze")
                  )}
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-secondary/20 px-3 py-1 font-semibold text-secondary-ink">{t("estimate")}</span>
                  <span className="text-muted">{t(`confidence.${estimate.confidence}`)}</span>
                </p>
                <p>{t("estimateHint")}</p>
                {estimate.note ? <p className="text-muted">{estimate.note}</p> : null}
              </div>
              {editor}
              <label className="flex min-h-touch items-center gap-3">
                <input type="checkbox" className="size-6 accent-primary" checked={keepPhoto} onChange={(e) => setKeepPhoto(e.target.checked)} />
                <span>
                  {t("keepPhoto")}
                  <span className="block text-muted">{t("keepPhotoHint")}</span>
                </span>
              </label>
            </>
          )}
        </section>
      ) : null}

      {tab === "manual" ? (
        <section className="flex flex-col gap-4">
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              startSearch(async () => setResults(await searchRecipesForLog(query)));
            }}
          >
            <label htmlFor="procurar-receita" className="font-semibold">
              {t("searchRecipes")}
            </label>
            <div className="flex gap-2">
              <Input id="procurar-receita" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} maxLength={60} />
              <Button type="submit" aria-label={t("searchRecipes")} disabled={searching}>
                {searching ? <Loader2 className="animate-spin" aria-hidden /> : <Search aria-hidden />}
              </Button>
            </div>
          </form>
          {results ? (
            results.length ? (
              <ul className="flex flex-col gap-2">
                {results.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setRows((rs) => [...rs, toRow({ name: r.title, portion: r.portion, kcal: r.kcal, proteinG: r.proteinG, carbsG: r.carbsG, fatG: r.fatG })])}
                      className="flex min-h-touch w-full items-center gap-2 rounded-xl border-2 border-border bg-surface px-4 py-2 text-left hover:border-primary"
                    >
                      <Plus className="size-5 shrink-0 text-primary" aria-hidden />
                      <span>{t("addRecipe", { title: r.title })}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{t("noRecipes")}</p>
            )
          ) : null}
          <p className="text-muted">{t("optionalValues")}</p>
          {editor}
        </section>
      ) : null}

      {rows.length ? (
        <section className="flex flex-col gap-4 border-t border-border pt-4">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t("mealType")}</span>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="min-h-touch rounded-lg border-2 border-border bg-surface px-4 text-base">
              <option value="">{t("mealTypeNone")}</option>
              {MEAL_LOG_TYPES.map((m) => (
                <option key={m} value={m}>
                  {tm(m)}
                </option>
              ))}
            </select>
          </label>
          {totals.proteinG != null || totals.kcal != null ? (
            <p className="text-lg font-semibold">
              {hideCalories || totals.kcal == null ? t("totalNoKcal", { protein: fmt(totals.proteinG ?? 0) }) : t("total", { kcal: fmt(totals.kcal), protein: fmt(totals.proteinG ?? 0) })}
            </p>
          ) : null}
          <Button type="button" size="full" onClick={save} disabled={saving}>
            {saving ? t("saving") : t("save")}
          </Button>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

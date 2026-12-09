"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/client";
import { CHECKIN_SYMPTOMS, MOOD_EMOJI, MOODS, type Checkin, type CheckinInput, type CheckinSymptom, type Mood } from "@/lib/checkin/schema";
import { enqueue } from "@/lib/checkin/queue";
import type { RedFlag } from "@/lib/health/red-flags";
import { saveCheckin } from "@/server/app/checkins";
import { RedFlagNotice } from "./red-flag-notice";
import { ChoiceScale } from "./choice-scale";

const SCALE = [1, 2, 3, 4, 5] as const;
type Scale = (typeof SCALE)[number];

export interface CheckinFormProps {
  date: string;
  initial: Checkin | null;
  /** Perguntas opcionais que fazem sentido para ela. */
  /** "period" na perimenopausa; "bleeding" depois da menopausa (bandeira vermelha). */
  askPeriod: "period" | "bleeding" | false;
  askHrt: boolean;
  onSaved?: (result: { queued: boolean; redFlags: RedFlag[]; checkin: CheckinInput }) => void;
  submitLabel?: string;
}

/** Registo diário em menos de 30 segundos: sono, energia, humor e sintomas; o resto é opcional. */
export function CheckinForm({ date, initial, askPeriod, askHrt, onSaved, submitLabel }: CheckinFormProps) {
  const t = useTranslations("Checkin");
  const [sleep, setSleep] = useState<Scale | null>((initial?.sleep as Scale) ?? null);
  const [energy, setEnergy] = useState<Scale | null>((initial?.energy as Scale) ?? null);
  const [mood, setMood] = useState<Mood | null>(initial?.mood ?? null);
  const [symptoms, setSymptoms] = useState<CheckinSymptom[]>(initial?.symptoms ?? []);
  const [hotFlashes, setHotFlashes] = useState<number>(initial?.hotFlashesCount ?? 1);
  const [extra, setExtra] = useState({
    periodToday: initial?.periodToday ?? null,
    hrtTaken: initial?.hrtTaken ?? null,
    supplementsTaken: initial?.supplementsTaken ?? null,
    alcohol: initial?.alcohol ?? null,
    caffeine: initial?.caffeine ?? null,
  });
  const [note, setNote] = useState(initial?.note ?? "");
  const [status, setStatus] = useState<{ kind: "saved" | "queued" | "error"; error?: string } | null>(null);
  const [redFlags, setRedFlags] = useState<RedFlag[]>([]);
  const [pending, startTransition] = useTransition();

  const toggle = (s: CheckinSymptom) => setSymptoms((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sleep === null || energy === null || mood === null) {
      setStatus({ kind: "error", error: "invalid" });
      return;
    }
    const input: CheckinInput = {
      date,
      sleep,
      energy,
      mood,
      symptoms,
      hotFlashesCount: symptoms.includes("hot_flashes") ? hotFlashes : null,
      ...extra,
      periodToday: askPeriod ? extra.periodToday : null,
      hrtTaken: askHrt ? extra.hrtTaken : null,
      note: note.trim() || null,
    };
    startTransition(async () => {
      const queue = () => {
        enqueue(input);
        setStatus({ kind: "queued" });
        onSaved?.({ queued: true, redFlags: [], checkin: input });
      };
      if (typeof navigator !== "undefined" && navigator.onLine === false) return queue();
      try {
        const res = await saveCheckin(input);
        if (!res.ok) {
          setStatus({ kind: "error", error: res.error });
          return;
        }
        setRedFlags(res.redFlags);
        setStatus({ kind: "saved" });
        track("checkin_done", { symptoms: symptoms.length, edited: Boolean(initial) });
        onSaved?.({ queued: false, redFlags: res.redFlags, checkin: input });
      } catch {
        queue();
      }
    });
  };

  const yesNo = (key: keyof typeof extra, label?: string) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{label ?? t(key)}</legend>
      <div className="grid grid-cols-2 gap-2">
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={extra[key] === v}
            onClick={() => setExtra((cur) => ({ ...cur, [key]: cur[key] === v ? null : v }))}
            className={cn(
              "min-h-touch rounded-xl border-2 font-semibold",
              extra[key] === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface",
            )}
          >
            {v ? t("yes") : t("no")}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
      <ChoiceScale label={t("sleep")} options={SCALE} value={sleep} onChange={setSleep} display={(v) => v} describe={(v) => `${v}: ${t(`scale.${v}`)}`} />
      <ChoiceScale
        label={t("energy")}
        options={SCALE}
        value={energy}
        onChange={setEnergy}
        display={(v) => v}
        describe={(v) => `${v}: ${t(`energyScale.${v}`)}`}
      />
      <ChoiceScale label={t("mood")} options={MOODS} value={mood} onChange={setMood} display={(v) => <span aria-hidden>{MOOD_EMOJI[v]}</span>} describe={(v) => t(`moods.${v}`)} />

      <fieldset className="flex flex-col gap-3">
        <legend className="text-xl font-semibold">{t("symptoms")}</legend>
        <p className="text-muted">{t("symptomsHint")}</p>
        <div className="flex flex-wrap gap-2">
          {CHECKIN_SYMPTOMS.map((s) => {
            const on = symptoms.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s)}
                className={cn(
                  "min-h-touch rounded-full border-2 px-4 font-medium",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface hover:border-primary",
                )}
              >
                {t(`symptom.${s}`)}
              </button>
            );
          })}
        </div>
        {symptoms.includes("hot_flashes") ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="hot-flashes-count">{t("hotFlashesCount")}</Label>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" aria-label={t("less")} onClick={() => setHotFlashes((n) => Math.max(0, n - 1))}>
                <Minus aria-hidden />
              </Button>
              <output id="hot-flashes-count" aria-live="polite" className="min-w-12 text-center text-2xl font-semibold">
                {hotFlashes}
              </output>
              <Button type="button" variant="outline" aria-label={t("more")} onClick={() => setHotFlashes((n) => Math.min(50, n + 1))}>
                <Plus aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
      </fieldset>

      <details className="rounded-2xl border border-border bg-surface px-5" open={Boolean(initial?.note || initial?.alcohol != null)}>
        <summary className="flex min-h-touch cursor-pointer items-center py-3 text-lg font-semibold">{t("optional")}</summary>
        <div className="flex flex-col gap-5 pb-5">
          {askPeriod ? yesNo("periodToday", askPeriod === "bleeding" ? t("bleedingToday") : t("periodToday")) : null}
          {askHrt ? yesNo("hrtTaken") : null}
          {yesNo("supplementsTaken")}
          {yesNo("alcohol")}
          {yesNo("caffeine")}
          <div className="flex flex-col gap-2">
            <Label htmlFor="checkin-note">{t("note")}</Label>
            <textarea
              id="checkin-note"
              value={note}
              maxLength={2000}
              rows={3}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("notePlaceholder")}
              className="w-full rounded-lg border-2 border-border bg-surface px-4 py-3 text-lg text-foreground"
            />
          </div>
        </div>
      </details>

      <FormMessage>{status?.kind === "error" ? t(`errors.${status.error}`) : null}</FormMessage>
      {status?.kind === "saved" ? (
        <p role="status" className="font-semibold text-success-ink">
          {t("saved")}
        </p>
      ) : null}
      {status?.kind === "queued" ? <p role="status">{t("queued")}</p> : null}
      <RedFlagNotice flags={redFlags} />

      <Button type="submit" size="full" disabled={pending}>
        {pending ? t("saving") : (submitLabel ?? t("save"))}
      </Button>
    </form>
  );
}

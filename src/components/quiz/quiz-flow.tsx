"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/ui/form-message";
import { getAnalyticsConsent, identifyAnonymous, track } from "@/lib/analytics/client";
import {
  ACTIVITY,
  COOKING,
  GOALS,
  HRT,
  isStepComplete,
  isWeightLossAllowed,
  LIMITATIONS,
  MAX_AGE,
  MIN_AGE,
  PHASES,
  preparingPhrases,
  RESTRICTIONS,
  STRENGTH,
  SYMPTOMS,
  updateAnswers,
  visibleSteps,
  type QuizAnswers,
  type StepId,
} from "@/lib/quiz/definition";
import { saveQuizProgress, submitQuizEmail, type EmailStepError } from "@/app/[locale]/(funil)/quiz/actions";
import { Option } from "./option";
import { loadJson, QUIZ_KEY, removeKey, RESULT_KEY, saveJson, type StoredQuiz } from "./quiz-storage";

const PREPARING_MS = 6500;
/** Escolha única: avança sozinho depois de um instante (para se ver a seleção). */
const AUTO_ADVANCE_MS = 350;

export function QuizFlow() {
  const t = useTranslations("Quiz");
  const router = useRouter();
  const [state, setState] = useState<StoredQuiz | null>(null);
  const [underAge, setUnderAge] = useState(false);
  const trackedSteps = useRef(new Set<number>());

  // Carregar (ou começar) a sessão no aparelho.
  useEffect(() => {
    const stored = loadJson<StoredQuiz>(QUIZ_KEY);
    const initial = stored ?? { id: crypto.randomUUID(), stepIndex: 0, answers: {} };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(initial);
    identifyAnonymous(initial.id);
    if (!stored) track("quiz_start");
  }, []);

  const steps = useMemo(() => (state ? visibleSteps(state.answers) : []), [state]);
  const stepIndex = state ? Math.min(state.stepIndex, steps.length - 1) : 0;
  const step: StepId | undefined = steps[stepIndex];

  useEffect(() => {
    if (!state) return;
    saveJson(QUIZ_KEY, state);
    const n = stepIndex + 1;
    if (!trackedSteps.current.has(n)) {
      trackedSteps.current.add(n);
      track(`quiz_step_${n}`, { step: steps[stepIndex] });
    }
  }, [state, stepIndex, steps]);

  const persist = useCallback((next: StoredQuiz) => {
    void saveQuizProgress({
      id: next.id,
      step: next.stepIndex,
      answers: next.answers,
      analytics: getAnalyticsConsent() === "granted",
    }).catch(() => undefined);
  }, []);

  const setAnswers = useCallback((patch: Partial<QuizAnswers>) => {
    setState((s) => (s ? { ...s, answers: updateAnswers(s.answers, patch) } : s));
  }, []);

  const goTo = useCallback(
    (index: number) => {
      setState((s) => {
        if (!s) return s;
        const next = { ...s, stepIndex: Math.max(0, index) };
        persist(next);
        return next;
      });
      window.scrollTo({ top: 0 });
    },
    [persist],
  );

  const next = useCallback(() => goTo(stepIndex + 1), [goTo, stepIndex]);
  const back = useCallback(() => goTo(stepIndex - 1), [goTo, stepIndex]);

  /** Escolha única: grava e avança. */
  const choose = useCallback(
    (patch: Partial<QuizAnswers>) => {
      setAnswers(patch);
      window.setTimeout(() => goTo(stepIndex + 1), AUTO_ADVANCE_MS);
    },
    [goTo, setAnswers, stepIndex],
  );

  if (underAge) {
    return (
      <section className="flex flex-col gap-5">
        <h1 className="text-3xl font-semibold">{t("under18.title")}</h1>
        <p>{t("under18.text")}</p>
        <Button asChild size="full">
          <Link href="/">{t("under18.home")}</Link>
        </Button>
      </section>
    );
  }

  // A mesma altura mínima antes e depois de ler o progresso: o rodapé não salta.
  if (!state || !step) return <section className="min-h-[70vh]" aria-busy="true" />;
  const a = state.answers;
  const isInfo = step === "validation" || step === "preparing";
  const showProgress = step !== "preparing";

  return (
    <section className="flex min-h-[70vh] flex-col gap-6" aria-live="polite">
      {showProgress ? (
        <div className="flex flex-col gap-3">
          <div className="flex min-h-touch items-center justify-between gap-4">
            {stepIndex > 0 ? (
              <Button variant="ghost" onClick={back} className="-ml-3">
                <ArrowLeft aria-hidden /> {t("back")}
              </Button>
            ) : (
              <span />
            )}
            <span className="text-muted">{t("progress", { current: stepIndex + 1, total: steps.length })}</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-label={t("progress", { current: stepIndex + 1, total: steps.length })}
            className="h-2.5 w-full overflow-hidden rounded-full bg-border"
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} />
          </div>
        </div>
      ) : null}

      {step === "age" ? (
        <AgeStep
          value={a.age}
          onUnderAge={() => {
            removeKey(QUIZ_KEY);
            setUnderAge(true);
          }}
          onChoose={(age) => choose({ age })}
        />
      ) : null}

      {step === "phase" ? (
        <SingleChoice title={t("phase.title")} options={PHASES} value={a.phase} label={(v) => t(`phase.${v}`)} onChoose={(phase) => choose({ phase })} />
      ) : null}

      {step === "symptoms" ? (
        <StepShell title={t("symptoms.title")} hint={t("chooseMany")}>
          <div role="group" aria-label={t("symptoms.title")} className="flex flex-col gap-3">
            {SYMPTOMS.map((s) => (
              <Option
                key={s}
                multi
                selected={a.symptoms?.includes(s) ?? false}
                onClick={() => {
                  const cur = a.symptoms ?? [];
                  setAnswers({ symptoms: cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s] });
                }}
              >
                {t(`symptom.${s}`)}
              </Option>
            ))}
            <Option multi selected={a.noSymptoms === true} onClick={() => setAnswers({ noSymptoms: !a.noSymptoms })}>
              {t("symptoms.none")}
            </Option>
          </div>
          <ContinueButton disabled={!isStepComplete("symptoms", a)} onClick={next} />
        </StepShell>
      ) : null}

      {step === "mainSymptom" ? (
        <SingleChoice
          title={t("mainSymptom.title")}
          hint={t("mainSymptom.hint")}
          options={a.symptoms ?? []}
          value={a.mainSymptom}
          label={(v) => t(`symptom.${v}`)}
          onChoose={(mainSymptom) => choose({ mainSymptom })}
        />
      ) : null}

      {step === "validation" ? (
        <StepShell title={t("validation.title")}>
          <p className="text-xl">{t("validation.text")}</p>
          <ContinueButton onClick={next} />
        </StepShell>
      ) : null}

      {step === "hrt" ? (
        <SingleChoice title={t("hrt.title")} hint={t("hrt.hint")} options={HRT} value={a.hrt} label={(v) => t(`hrt.${v}`)} onChoose={(hrt) => choose({ hrt })} />
      ) : null}

      {step === "body" ? <BodyStep answers={a} onSave={(heightCm, weightKg) => { setAnswers({ heightCm, weightKg }); next(); }} /> : null}

      {step === "goal" ? (
        <StepShell title={t("goal.title")}>
          {!isWeightLossAllowed(a) ? <p className="rounded-lg border-2 border-border bg-surface p-4">{t("goal.loseWeightBlocked")}</p> : null}
          <div role="radiogroup" aria-label={t("goal.title")} className="flex flex-col gap-3">
            {GOALS.filter((g) => g !== "lose_weight" || isWeightLossAllowed(a)).map((g) => (
              <Option key={g} selected={a.goal === g} onClick={() => choose({ goal: g })}>
                {t(`goal.${g}`)}
              </Option>
            ))}
          </div>
        </StepShell>
      ) : null}

      {step === "sleep" ? (
        <SingleChoice
          title={t("sleep.title")}
          options={[1, 2, 3, 4, 5] as const}
          value={a.sleep as 1 | 2 | 3 | 4 | 5 | undefined}
          label={(v) => `${v} · ${t(`sleep.${v}`)}`}
          onChoose={(sleep) => choose({ sleep })}
        />
      ) : null}

      {step === "activity" ? (
        <SingleChoice title={t("activity.title")} options={ACTIVITY} value={a.activity} label={(v) => t(`activity.${v}`)} onChoose={(activity) => choose({ activity })} />
      ) : null}

      {step === "strength" ? (
        <SingleChoice title={t("strength.title")} options={STRENGTH} value={a.strength} label={(v) => t(`strength.${v}`)} onChoose={(strength) => choose({ strength })} />
      ) : null}

      {step === "limitations" ? (
        <MultiWithNone
          title={t("limitations.title")}
          options={LIMITATIONS}
          value={a.limitations}
          label={(v) => t(`limitations.${v}`)}
          noneLabel={t("limitations.none")}
          onChange={(limitations) => setAnswers({ limitations })}
          onContinue={next}
        />
      ) : null}

      {step === "food" ? (
        <MultiWithNone
          title={t("food.title")}
          options={RESTRICTIONS}
          value={a.restrictions}
          label={(v) => t(`food.${v}`)}
          noneLabel={t("food.none")}
          onChange={(restrictions) => setAnswers({ restrictions })}
          onContinue={next}
        >
          <DislikesField value={a.dislikes ?? []} onChange={(dislikes) => setAnswers({ dislikes })} />
        </MultiWithNone>
      ) : null}

      {step === "cooking" ? (
        <SingleChoice title={t("cooking.title")} options={COOKING} value={a.cookingTime} label={(v) => t(`cooking.${v}`)} onChoose={(cookingTime) => choose({ cookingTime })} />
      ) : null}

      {step === "preparing" ? <PreparingStep answers={a} onDone={next} /> : null}

      {step === "email" ? (
        <EmailStep
          state={state}
          onDone={(name) => {
            track("email_captured");
            saveJson(RESULT_KEY, { id: state.id, name, answers: state.answers });
            removeKey(QUIZ_KEY);
            router.push(`/resultado?s=${state.id}`);
          }}
        />
      ) : null}

      {!isInfo && stepIndex === 0 ? <p className="text-muted">{t("privacyNote")}</p> : null}
    </section>
  );
}

function StepShell({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {hint ? <p className="mt-2 text-muted">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

function ContinueButton({ onClick, disabled, type = "button" }: { onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  const t = useTranslations("Quiz");
  return (
    <Button type={type} size="full" onClick={onClick} disabled={disabled}>
      {t("continue")}
    </Button>
  );
}

function SingleChoice<T extends string | number>({
  title,
  hint,
  options,
  value,
  label,
  onChoose,
}: {
  title: string;
  hint?: string;
  options: readonly T[];
  value: T | undefined;
  label: (v: T) => string;
  onChoose: (v: T) => void;
}) {
  return (
    <StepShell title={title} hint={hint}>
      <div role="radiogroup" aria-label={title} className="flex flex-col gap-3">
        {options.map((o) => (
          <Option key={String(o)} selected={value === o} onClick={() => onChoose(o)}>
            {label(o)}
          </Option>
        ))}
      </div>
    </StepShell>
  );
}

function MultiWithNone<T extends string>({
  title,
  options,
  value,
  label,
  noneLabel,
  onChange,
  onContinue,
  children,
}: {
  title: string;
  options: readonly T[];
  value: T[] | undefined;
  label: (v: T) => string;
  noneLabel: string;
  onChange: (v: T[]) => void;
  onContinue: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("Quiz");
  const current = value ?? [];
  return (
    <StepShell title={title} hint={t("chooseMany")}>
      <div role="group" aria-label={title} className="flex flex-col gap-3">
        {options.map((o) => (
          <Option key={o} multi selected={current.includes(o)} onClick={() => onChange(current.includes(o) ? current.filter((x) => x !== o) : [...current, o])}>
            {label(o)}
          </Option>
        ))}
        <Option multi selected={value !== undefined && current.length === 0} onClick={() => onChange([])}>
          {noneLabel}
        </Option>
      </div>
      {children}
      <ContinueButton disabled={value === undefined} onClick={onContinue} />
    </StepShell>
  );
}

function AgeStep({ value, onChoose, onUnderAge }: { value?: number; onChoose: (age: number) => void; onUnderAge: () => void }) {
  const t = useTranslations("Quiz");
  const ages = Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => MIN_AGE + i);
  return (
    <StepShell title={t("age.title")}>
      <Label htmlFor="quiz-age" className="sr-only">
        {t("age.label")}
      </Label>
      <select
        id="quiz-age"
        className="min-h-14 w-full rounded-lg border-2 border-border bg-surface px-4 text-lg text-foreground"
        value={value ?? ""}
        onChange={(e) => {
          if (e.target.value === "under18") onUnderAge();
          else if (e.target.value) onChoose(Number(e.target.value));
        }}
      >
        <option value="" disabled>
          {t("age.placeholder")}
        </option>
        <option value="under18">{t("age.under18")}</option>
        {ages.map((age) => (
          <option key={age} value={age}>
            {t("age.years", { age })}
          </option>
        ))}
      </select>
    </StepShell>
  );
}

function BodyStep({ answers, onSave }: { answers: QuizAnswers; onSave: (heightCm: number, weightKg: number) => void }) {
  const t = useTranslations("Quiz");
  const [height, setHeight] = useState(answers.heightCm?.toString() ?? "");
  const [weight, setWeight] = useState(answers.weightKg?.toString().replace(".", ",") ?? "");
  const [error, setError] = useState<string | null>(null);

  return (
    <StepShell title={t("body.title")} hint={t("body.hint")}>
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const h = Number(height.replace(",", "."));
          const w = Number(weight.replace(",", "."));
          if (!(h >= 120 && h <= 220)) return setError(t("body.invalidHeight"));
          if (!(w >= 30 && w <= 300)) return setError(t("body.invalidWeight"));
          setError(null);
          onSave(Math.round(h), Math.round(w * 10) / 10);
        }}
      >
        <FormMessage>{error}</FormMessage>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quiz-height">{t("body.height")}</Label>
          <Input id="quiz-height" inputMode="numeric" autoComplete="off" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="165" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quiz-weight">{t("body.weight")}</Label>
          <Input id="quiz-weight" inputMode="decimal" autoComplete="off" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="70" />
        </div>
        <ContinueButton type="submit" disabled={!height || !weight} />
      </form>
    </StepShell>
  );
}

function DislikesField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTranslations("Quiz");
  const [text, setText] = useState(value.join(", "));
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="quiz-dislikes">{t("food.dislikesLabel")}</Label>
      <Input
        id="quiz-dislikes"
        value={text}
        placeholder={t("food.dislikesPlaceholder")}
        aria-describedby="quiz-dislikes-hint"
        onChange={(e) => setText(e.target.value)}
        onBlur={() =>
          onChange(
            text
              .split(",")
              .map((s) => s.trim().slice(0, 40))
              .filter(Boolean)
              .slice(0, 20),
          )
        }
      />
      <p id="quiz-dislikes-hint" className="text-muted">
        {t("food.dislikesHint")}
      </p>
    </div>
  );
}

function PreparingStep({ answers, onDone }: { answers: QuizAnswers; onDone: () => void }) {
  const t = useTranslations("Quiz");
  const phrases = useMemo(() => preparingPhrases(answers), [answers]);
  const [i, setI] = useState(0);

  useEffect(() => {
    track("quiz_complete");
    const tick = window.setInterval(() => setI((n) => Math.min(n + 1, phrases.length - 1)), PREPARING_MS / phrases.length);
    const done = window.setTimeout(onDone, PREPARING_MS);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(done);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center gap-8 py-10 text-center" role="status">
      <div className="relative size-28" aria-hidden>
        <div className="absolute inset-0 rounded-full border-8 border-border" />
        <div className="absolute inset-0 animate-spin rounded-full border-8 border-transparent border-t-primary [animation-duration:1.4s]" />
      </div>
      <h1 className="text-3xl font-semibold">{t("preparing.title")}</h1>
      <p className="min-h-16 text-xl">{t(`preparing.${phrases[i]}`)}</p>
    </div>
  );
}

function EmailStep({ state, onDone }: { state: StoredQuiz; onDone: (name: string) => void }) {
  const t = useTranslations("Quiz");
  const tl = useTranslations("Legal");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<EmailStepError | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "");
    setPending(true);
    const res = await submitQuizEmail({
      id: state.id,
      answers: state.answers,
      name,
      email: String(f.get("email") ?? ""),
      terms: f.get("terms") === "on",
      health: f.get("health") === "on",
      ai: f.get("ai") === "on",
      marketing: f.get("marketing") === "on",
      analytics: getAnalyticsConsent() === "granted",
    }).catch(() => ({ error: "generic" as const }));
    setPending(false);
    if ("error" in res) setError(res.error);
    else onDone(name.trim());
  }

  const check = (name: string, label: React.ReactNode, required?: boolean) => (
    <label className="flex min-h-touch items-start gap-3">
      <input type="checkbox" name={name} className="mt-1 size-6 shrink-0 accent-primary" required={required} />
      <span>
        {label}
        {required ? <span className="text-muted"> ({t("email.required")})</span> : null}
      </span>
    </label>
  );

  return (
    <StepShell title={t("email.title")} hint={t("email.subtitle")}>
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        <FormMessage>{error ? t(`email.errors.${error}`) : null}</FormMessage>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quiz-name">{t("email.name")}</Label>
          <Input id="quiz-name" name="name" autoComplete="given-name" required placeholder={t("email.namePlaceholder")} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="quiz-email">{t("email.email")}</Label>
          <Input id="quiz-email" name="email" type="email" inputMode="email" autoComplete="email" required placeholder={t("email.emailPlaceholder")} />
        </div>
        <fieldset className="flex flex-col gap-3">
          {check("terms", t("email.terms"), true)}
          <div className="flex flex-wrap gap-x-6 pl-9">
            <Link href="/termos" target="_blank" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {tl("termsTitle")}
            </Link>
            <Link href="/privacidade" target="_blank" className="inline-flex min-h-touch items-center font-semibold text-primary underline underline-offset-4">
              {tl("privacyTitle")}
            </Link>
          </div>
          {check("health", t("email.health"), true)}
          {check("ai", t("email.ai"))}
          {check("marketing", t("email.marketing"))}
        </fieldset>
        <Button type="submit" size="full" disabled={pending}>
          {t("email.submit")}
        </Button>
      </form>
    </StepShell>
  );
}

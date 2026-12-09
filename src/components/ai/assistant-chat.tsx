"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { getPathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { RedFlagNotice } from "@/components/checkin/red-flag-notice";
import { track } from "@/lib/analytics/client";
import type { RedFlag } from "@/lib/health/red-flags";
import type { AssistantBlock, AssistantEvent, Proposal } from "@/lib/ai/assistant-events";
import { setMessageFeedback } from "@/server/ai/assistant/actions";
import { cn } from "@/lib/utils";
import { AiFallback } from "./ai-fallback";
import { ProposalCard } from "./proposal-card";
import { RichText } from "./rich-text";

export interface Bubble {
  role: "user" | "assistant";
  text: string;
  proposals: Proposal[];
  messageId: number | null;
  feedback: 1 | -1 | null;
  notice?: "refusal" | "error";
  errorKind?: string;
  redFlags?: RedFlag[];
}

function Feedback({ messageId, initial }: { messageId: number; initial: 1 | -1 | null }) {
  const t = useTranslations("Assistant");
  const [value, setValue] = useState(initial);
  const [, start] = useTransition();
  const choose = (v: 1 | -1) =>
    start(async () => {
      const next = value === v ? null : v;
      setValue(next);
      const res = await setMessageFeedback(messageId, next);
      if (res.ok && next) track("ai_chat_feedback", { value: next });
    });
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => choose(1)}
        aria-pressed={value === 1}
        aria-label={t("feedbackUp")}
        className={cn("inline-flex size-12 items-center justify-center rounded-lg", value === 1 ? "bg-primary/15 text-primary" : "text-muted hover:bg-primary/10")}
      >
        <ThumbsUp className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => choose(-1)}
        aria-pressed={value === -1}
        aria-label={t("feedbackDown")}
        className={cn("inline-flex size-12 items-center justify-center rounded-lg", value === -1 ? "bg-primary/15 text-primary" : "text-muted hover:bg-primary/10")}
      >
        <ThumbsDown className="size-5" aria-hidden />
      </button>
      {value ? (
        <span role="status" className="text-muted">
          {t("feedbackThanks")}
        </span>
      ) : null}
    </div>
  );
}

/** Ecrã do assistente: perguntas, respostas em streaming, cartões de proposta e 👍/👎. */
export function AssistantChat({
  conversationId: initialId,
  initialBubbles,
  suggestions,
  blocked: initialBlocked,
}: {
  conversationId: string | null;
  initialBubbles: Bubble[];
  suggestions: string[];
  blocked: AssistantBlock | null;
}) {
  const t = useTranslations("Assistant");
  const locale = useLocale();
  const [conversationId, setConversationId] = useState(initialId);
  const [bubbles, setBubbles] = useState<Bubble[]>(initialBubbles);
  const [blocked, setBlocked] = useState<AssistantBlock | null>(initialBlocked);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<"long" | "newFromSummary" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [bubbles.length, busy]);

  const updateLast = (fn: (b: Bubble) => Bubble) =>
    setBubbles((list) => {
      const copy = [...list];
      copy[copy.length - 1] = fn(copy[copy.length - 1]);
      return copy;
    });

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setInput("");
    setNote(null);
    setBubbles((list) => [...list, { role: "user", text: q, proposals: [], messageId: null, feedback: null }, { role: "assistant", text: "", proposals: [], messageId: null, feedback: null }]);
    track("ai_chat_message");
    try {
      const res = await fetch("/api/assistente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message: q }),
      });
      if (!res.ok || !res.body) {
        const reason = ((await res.json().catch(() => ({}))) as { error?: AssistantBlock }).error ?? "invalid";
        if (reason === "limit") track("ai_limit_reached");
        setBubbles((list) => list.slice(0, -2));
        setInput(q);
        setBlocked(reason);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as AssistantEvent;
          if (e.type === "text") updateLast((b) => ({ ...b, text: b.text + e.delta }));
          else if (e.type === "proposal") {
            track("ai_swap_proposed", { kind: e.proposal.kind });
            updateLast((b) => ({ ...b, proposals: [...b.proposals, e.proposal] }));
          } else if (e.type === "red_flag") updateLast((b) => ({ ...b, redFlags: e.flags as RedFlag[] }));
          else if (e.type === "conversation") {
            if (conversationId) setNote("newFromSummary");
            setConversationId(e.id);
            window.history.replaceState(null, "", getPathname({ href: `/pergunta/${e.id}`, locale }));
          } else if (e.type === "done") {
            updateLast((b) => ({ ...b, messageId: e.messageId }));
            if (e.limitReachedSoon) setNote("long");
          } else if (e.type === "refusal") {
            track("ai_refusal");
            updateLast((b) => ({ ...b, text: "", proposals: [], notice: "refusal" }));
          } else if (e.type === "error") {
            track("ai_error", { kind: e.kind });
            updateLast((b) => ({ ...b, text: "", proposals: [], notice: "error", errorKind: e.kind }));
          }
        }
      }
    } catch {
      track("ai_error", { kind: "connection" });
      updateLast((b) => ({ ...b, text: "", notice: "error", errorKind: "connection" }));
    } finally {
      setBusy(false);
    }
  }

  const errorText = (kind?: string) => (kind && t.has(`error.${kind}`) ? t(`error.${kind}` as never) : t("error.default"));

  return (
    <div className="flex flex-col gap-5">
      {bubbles.length === 0 && !blocked ? (
        <section aria-labelledby="sugestoes" className="flex flex-col gap-3">
          <h2 id="sugestoes" className="text-xl font-semibold">
            {t("suggestionsTitle")}
          </h2>
          <ul className="flex flex-col gap-3">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => ask(s)}
                  className="min-h-touch w-full rounded-xl border-2 border-border bg-surface px-4 py-3 text-left font-medium hover:border-primary"
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div role="log" aria-live="polite" aria-busy={busy} className="flex flex-col gap-4">
        {bubbles.map((b, i) => {
          const last = i === bubbles.length - 1;
          if (b.role === "user")
            return (
              <div key={i} className="ml-8 self-end rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-primary-foreground">
                <span className="sr-only">{t("you")}: </span>
                <p className="whitespace-pre-line">{b.text}</p>
              </div>
            );
          return (
            <div key={i} className="mr-4 flex flex-col gap-3">
              {b.redFlags?.length ? <RedFlagNotice flags={b.redFlags} /> : null}
              <div className="rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3">
                <span className="sr-only">{t("assistant")}: </span>
                {b.notice === "refusal" ? <p>{t("refusal")}</p> : b.notice === "error" ? <p>{errorText(b.errorKind)}</p> : null}
                {!b.notice && b.text ? <RichText text={b.text} /> : null}
                {!b.notice && !b.text && last && busy ? (
                  <p className="flex items-center gap-2 text-muted">
                    <Loader2 className="size-5 animate-spin" aria-hidden /> {t("thinking")}
                  </p>
                ) : null}
              </div>
              {b.proposals.map((p, j) => (
                <ProposalCard key={j} proposal={p} />
              ))}
              {b.messageId && !b.notice ? <Feedback messageId={b.messageId} initial={b.feedback} /> : null}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {note ? (
        <p role="status" className="rounded-xl bg-primary/10 px-4 py-3">
          {note === "long" ? t("longConversation") : t("newFromSummary")}
        </p>
      ) : null}

      {blocked ? (
        <AiFallback reason={blocked} />
      ) : (
        <form
          className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-background pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <label htmlFor="pergunta" className="sr-only">
            {t("label")}
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="pergunta"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              maxLength={2000}
              rows={2}
              placeholder={t("placeholder")}
              className="min-h-touch flex-1 resize-none rounded-xl border-2 border-border bg-surface px-4 py-3 text-lg focus:border-primary focus:outline-none"
            />
            <Button type="submit" disabled={busy || !input.trim()} aria-label={t("send")} className="h-14">
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            </Button>
          </div>
          <p className="text-muted">{t("disclaimer")}</p>
        </form>
      )}
    </div>
  );
}

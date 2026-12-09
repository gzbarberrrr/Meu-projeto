"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, MessageCircle, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDecimal } from "@/lib/format";
import { shoppingListText, type ShoppingSection } from "@/lib/plans/shopping";

export const SHOPPING_KEY_PREFIX = "np-shopping-";

/** Lista agrupada por secção do supermercado. O que já está no carrinho fica guardado só neste aparelho. */
export function ShoppingList({ sections, week, title }: { sections: ShoppingSection[]; week: string; title: string }) {
  const t = useTranslations("Shopping");
  const locale = useLocale();
  const storageKey = `${SHOPPING_KEY_PREFIX}${week}`;
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- estado guardado no aparelho, só existe no navegador
      if (raw) setChecked(new Set(JSON.parse(raw) as string[]));
      // Listas de semanas anteriores já não servem.
      for (const key of Object.keys(localStorage)) if (key.startsWith(SHOPPING_KEY_PREFIX) && key !== storageKey) localStorage.removeItem(key);
    } catch {
      // sem armazenamento: a lista funciona na mesma, só não guarda o que foi marcado
    }
    setCanShare(typeof navigator.share === "function");
  }, [storageKey]);

  const toggle = (key: string) =>
    setChecked((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]));
      } catch {
        // ignorar
      }
      return next;
    });

  const total = sections.reduce((s, sec) => s + sec.items.length, 0);
  const q = (v: number) => formatDecimal(v, locale);
  const label = (item: { quantity: number | null; unit: string | null }) =>
    item.quantity == null ? t("toTaste") : `${q(item.quantity)}${item.unit ? ` ${t.has(`unit.${item.unit}`) ? t(`unit.${item.unit}`) : item.unit}` : ""}`;

  const text = useMemo(
    () =>
      shoppingListText(
        title,
        sections.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, unit: i.unit && t.has(`unit.${i.unit}`) ? t(`unit.${i.unit}`) : i.unit })) })),
        (s) => t(`section.${s}`),
        q,
        t("toTaste"),
        checked,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sections, checked, title],
  );

  const share = async () => {
    try {
      await navigator.share({ title, text });
    } catch {
      // cancelado
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <p className="font-semibold" aria-live="polite">
        {t("progress", { done: [...checked].filter((k) => sections.some((s) => s.items.some((i) => i.key === k))).length, total })}
      </p>
      {sections.map((s) => (
        <section key={s.section} aria-labelledby={`sec-${s.section}`} className="flex flex-col gap-2">
          <h2 id={`sec-${s.section}`} className="text-2xl font-semibold">
            {t(`section.${s.section}`)}
          </h2>
          <ul className="flex flex-col gap-2">
            {s.items.map((item) => {
              const on = checked.has(item.key);
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(item.key)}
                    className="flex min-h-touch w-full items-center gap-4 rounded-xl border border-border bg-surface px-4 py-2 text-left"
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-md border-2",
                        on ? "border-success-ink bg-success-ink text-background" : "border-border",
                      )}
                      aria-hidden
                    >
                      {on ? <Check className="size-5" /> : null}
                    </span>
                    <span className={cn("flex-1", on && "text-muted line-through")}>{item.name}</span>
                    <span className="text-muted">{label(item)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="full">
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden /> {t("shareWhatsapp")}
          </a>
        </Button>
        {canShare ? (
          <Button variant="outline" size="full" onClick={share}>
            <Share2 aria-hidden /> {t("share")}
          </Button>
        ) : null}
      </div>
      {checked.size ? (
        <Button
          variant="ghost"
          onClick={() => {
            setChecked(new Set());
            try {
              localStorage.removeItem(storageKey);
            } catch {
              // ignorar
            }
          }}
        >
          {t("clear")}
        </Button>
      ) : null}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { deleteConversation } from "@/server/ai/assistant/actions";

export interface ConversationItem {
  id: string;
  title: string | null;
  updatedAt: string;
}

/** Lista de conversas com o assistente, em Eu, com a opção de apagar. */
export function ConversationList({ items }: { items: ConversationItem[] }) {
  const t = useTranslations("Assistant");
  const locale = useLocale();
  const [list, setList] = useState(items);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });

  if (!list.length) return <p className="text-muted">{t("conversationsEmpty")}</p>;
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col divide-y divide-border">
        {list.map((c) => {
          const title = c.title || t("untitled");
          return (
            <li key={c.id} className="flex items-center justify-between gap-2 py-2">
              <Link href={`/pergunta/${c.id}`} className="flex min-h-touch flex-1 flex-col justify-center font-semibold text-primary">
                <span className="line-clamp-2">{title}</span>
                <span className="font-normal text-muted">{fmt.format(new Date(c.updatedAt))}</span>
              </Link>
              <button
                type="button"
                disabled={pending}
                aria-label={t("deleteLabel", { title })}
                onClick={() => {
                  if (!window.confirm(t("deleteConfirm"))) return;
                  start(async () => {
                    const res = await deleteConversation(c.id);
                    if (res.ok) {
                      setList((l) => l.filter((x) => x.id !== c.id));
                      setStatus(t("deleted"));
                    }
                  });
                }}
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-primary/10 hover:text-foreground"
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      {status ? (
        <p role="status" className="text-muted">
          {status}
        </p>
      ) : null}
    </div>
  );
}

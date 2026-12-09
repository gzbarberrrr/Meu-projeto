"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { dequeue, readQueue } from "@/lib/checkin/queue";
import { saveCheckin } from "@/server/app/checkins";

/** Envia os registos feitos sem ligação assim que a internet volta. */
export function CheckinSync() {
  const t = useTranslations("Checkin");
  const router = useRouter();
  const [synced, setSynced] = useState(0);

  useEffect(() => {
    let running = false;
    const flush = async () => {
      if (running || navigator.onLine === false) return;
      const pending = Object.values(readQueue());
      if (!pending.length) return;
      running = true;
      let sent = 0;
      for (const c of pending) {
        try {
          const res = await saveCheckin(c);
          // Registos inválidos (ex.: dia demasiado antigo) também saem da fila.
          if (res.ok || res.error === "invalid" || res.error === "future") dequeue(c.date);
          if (res.ok) sent++;
        } catch {
          break;
        }
      }
      running = false;
      if (sent) {
        setSynced(sent);
        router.refresh();
      }
    };
    void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [router]);

  useEffect(() => {
    if (!synced) return;
    const id = setTimeout(() => setSynced(0), 6000);
    return () => clearTimeout(id);
  }, [synced]);

  if (!synced) return null;
  return (
    <p role="status" className="fixed inset-x-4 top-4 z-40 mx-auto max-w-md rounded-xl bg-primary px-4 py-3 text-center text-primary-foreground shadow-lg">
      {t("synced", { count: synced })}
    </p>
  );
}

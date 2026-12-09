"use client";

import { useTranslations } from "next-intl";
import { Dumbbell, HeartPulse, Sun, User, UtensilsCrossed } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/hoje", key: "today", Icon: Sun },
  { href: "/comer", key: "eat", Icon: UtensilsCrossed },
  { href: "/mexer", key: "move", Icon: Dumbbell },
  { href: "/sentir", key: "feel", Icon: HeartPulse },
  { href: "/eu", key: "me", Icon: User },
] as const;

/** Navegação inferior com 5 separadores (secção 9). */
export function BottomNav() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  return (
    <nav aria-label={t("label")} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {TABS.map(({ href, key, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-base font-medium",
                  active ? "text-primary" : "text-muted hover:text-foreground",
                )}
              >
                <Icon className={cn("size-6", active && "stroke-[2.5]")} aria-hidden />
                <span>{t(key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

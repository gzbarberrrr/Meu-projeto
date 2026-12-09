"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { THEME_KEY } from "./theme-script";

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const getSnapshot = () => document.documentElement.classList.contains("dark");
const getServerSnapshot = () => false;

export function ThemeToggle() {
  const t = useTranslations("Theme");
  const dark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // Armazenamento indisponível (modo privado): o tema vale só nesta sessão.
    }
  }

  return (
    <Button variant="ghost" onClick={toggle} aria-label={dark ? t("toLight") : t("toDark")}>
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
      <span>{dark ? t("light") : t("dark")}</span>
    </Button>
  );
}

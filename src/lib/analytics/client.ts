"use client";

import type { PostHog } from "posthog-js";
import { parseUtm, sanitizeProps, UTM_COOKIE, type AnalyticsEvent } from "./events";

export const CONSENT_KEY = "np-analytics-consent";
type Consent = "granted" | "denied";

declare global {
  interface Window {
    /** Registo local dos eventos (útil para testes e para depurar o funil). */
    __npEvents?: { event: string; props: Record<string, unknown> }[];
  }
}

// A biblioteca só é descarregada depois do "Aceitar": sem consentimento, nem chega ao aparelho.
let client: Promise<PostHog | null> | null = null;

export function getAnalyticsConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function setAnalyticsConsent(value: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // sem armazenamento: vale só nesta visita
  }
  if (client) {
    void client.then((ph) => {
      if (!ph) return;
      if (value === "denied") ph.opt_out_capturing();
      else ph.opt_in_capturing();
    });
  }
  window.dispatchEvent(new Event("np-consent-change"));
}

function withClient(fn: (ph: PostHog) => void) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || getAnalyticsConsent() !== "granted") return;
  client ??= import("posthog-js")
    .then(({ default: ph }) => {
      ph.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
        autocapture: false,
        capture_pageview: false,
        capture_pageleave: false,
        disable_session_recording: true,
        person_profiles: "identified_only",
        property_denylist: ["$ip"],
      });
      return ph;
    })
    .catch(() => null);
  void client.then((ph) => {
    if (ph) fn(ph);
  });
}

export function readUtm() {
  const match = document.cookie.match(new RegExp(`(?:^|; )${UTM_COOKIE}=([^;]*)`));
  return parseUtm(match?.[1]);
}

export function track(event: AnalyticsEvent, props: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const payload = sanitizeProps({ ...readUtm(), ...props });
  (window.__npEvents ??= []).push({ event, props: payload });
  withClient((ph) => ph.capture(event, payload));
}

/** Liga os eventos a um identificador anónimo (id da sessão do quiz), nunca ao email. */
export function identifyAnonymous(id: string) {
  withClient((ph) => ph.identify(id));
}

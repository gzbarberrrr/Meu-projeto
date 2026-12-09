import "server-only";
import { PostHog } from "posthog-node";
import { sanitizeProps, type AnalyticsEvent } from "./events";

/**
 * Eventos do servidor (ex.: webhooks do Stripe). Só com consentimento de analítica e
 * sempre com um identificador anónimo (id da sessão do quiz), nunca o email.
 */
export async function captureServer(distinctId: string | null, event: AnalyticsEvent, props: Record<string, unknown>, consented: boolean) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || !distinctId || !consented) return;
  const client = new PostHog(key, { host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com", flushAt: 1, flushInterval: 0 });
  client.capture({ distinctId, event, properties: { ...sanitizeProps(props), $process_person_profile: false } });
  await client.shutdown();
}

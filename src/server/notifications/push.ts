import "server-only";
import webpush from "web-push";

let configured: boolean | null = null;

/** Web Push só funciona com as chaves VAPID. Sem elas, as notificações não são enviadas (e nada falha). */
export function isPushConfigured(): boolean {
  if (configured !== null) return configured;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  configured = Boolean(publicKey && privateKey && subject);
  if (configured) webpush.setVapidDetails(subject!, publicKey!, privateKey!);
  return configured;
}

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

export type PushOutcome = "sent" | "gone" | "failed";

/** Envia para um aparelho. "gone" quer dizer que a autorização já não existe e deve ser apagada. */
export async function sendPush(target: PushTarget, payload: PushPayload): Promise<PushOutcome> {
  if (!isPushConfigured()) return "failed";
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60, urgency: "normal" },
    );
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("[push] falha a enviar", status ?? error);
    return "failed";
  }
}

/** Só para testes. */
export function resetPushConfigForTests() {
  configured = null;
}

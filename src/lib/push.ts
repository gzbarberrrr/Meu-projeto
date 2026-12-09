/** Notificações no browser: pede autorização e devolve a subscrição Web Push (se houver chave VAPID). */
export type PushResult = { status: "granted"; subscription: PushSubscriptionJSON | null } | { status: "denied" | "unsupported" };

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function requestPush(): Promise<PushResult> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return { status: "unsupported" };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { status: "denied" };
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key || !("PushManager" in window)) return { status: "granted", subscription: null };
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
    return { status: "granted", subscription: sub.toJSON() };
  } catch {
    return { status: "granted", subscription: null };
  }
}

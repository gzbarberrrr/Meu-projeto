import type { CheckinInput } from "./schema";

/** Registos feitos sem ligação: ficam no telemóvel e sincronizam depois (secção 15). */
export const QUEUE_KEY = "np-checkin-queue";

export function readQueue(): Record<string, CheckinInput> {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    return parsed && typeof parsed === "object" ? (parsed as Record<string, CheckinInput>) : {};
  } catch {
    return {};
  }
}

function writeQueue(q: Record<string, CheckinInput>) {
  try {
    if (Object.keys(q).length) localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
    else localStorage.removeItem(QUEUE_KEY);
  } catch {
    // sem armazenamento
  }
}

/** O registo mais recente de cada dia substitui o anterior. */
export function enqueue(c: CheckinInput) {
  writeQueue({ ...readQueue(), [c.date]: c });
}

export function dequeue(date: string) {
  const q = readQueue();
  delete q[date];
  writeQueue(q);
}

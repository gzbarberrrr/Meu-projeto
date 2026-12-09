import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeDb } from "./helpers/fake-db";

const state = { user: { id: "u1" } as { id: string } | null, aiEnabled: true, subscribed: true, spend: 0, used: 0 };

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: async () => ({ user: state.user }),
  hasActiveSubscription: async () => state.subscribed,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => fakeDb((c) => (c.table === "profiles" ? { data: { ai_enabled: state.aiEnabled } } : undefined)),
  createServiceClient: () => fakeDb(),
}));
vi.mock("@/server/ai/usage", () => ({
  monthSpendUsd: async () => state.spend,
  usesSince: async () => state.used,
}));

import { aiAccess, aiAllowedForBackground } from "@/server/ai/access";

beforeEach(() => {
  Object.assign(state, { user: { id: "u1" }, aiEnabled: true, subscribed: true, spend: 0, used: 0 });
  process.env.ANTHROPIC_API_KEY = "teste";
});

describe("quem pode usar a IA", () => {
  it("sem chave, a app usa sempre a alternativa sem IA", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "not_configured" });
    expect(await aiAllowedForBackground()).toBe(false);
  });

  it("só com sessão, interruptor ligado e subscrição ativa (ou experimental)", async () => {
    expect(await aiAccess("assistant")).toEqual({ ok: true, userId: "u1" });
    state.aiEnabled = false;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "disabled" });
    state.aiEnabled = true;
    state.subscribed = false;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "no_subscription" });
    state.user = null;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "signed_out" });
  });

  it("limites diários: 30 mensagens e 10 fotografias", async () => {
    state.used = 29;
    expect((await aiAccess("assistant")).ok).toBe(true);
    state.used = 30;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "limit" });
    state.used = 9;
    expect((await aiAccess("meal_photo")).ok).toBe(true);
    state.used = 10;
    expect(await aiAccess("meal_photo")).toEqual({ ok: false, reason: "limit" });
  });

  it("teto mensal global: acima dele, ninguém usa a IA", async () => {
    state.spend = 300;
    expect(await aiAccess("assistant")).toEqual({ ok: false, reason: "budget" });
    expect(await aiAllowedForBackground()).toBe(false);
  });
});

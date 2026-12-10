import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { normalizeReferralCode, REFERRAL_COOKIE } from "@/lib/referrals/code";
import { generateReferralCode, getOrCreateReferralCode, recordReferralJoin, rewardReferrer } from "@/server/referrals";
import { GET as inviteRoute } from "@/app/api/convite/route";
import { fakeDb, type DbCall } from "./helpers/fake-db";

describe("códigos de convite", () => {
  it("curtos, sem caracteres que se confundem, e validados", () => {
    for (let i = 0; i < 50; i++) expect(generateReferralCode()).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(normalizeReferralCode(" abc23xyz ")).toBe("ABC23XYZ");
    expect(normalizeReferralCode("abc")).toBeNull();
    expect(normalizeReferralCode("ABC-123")).toBeNull();
    expect(normalizeReferralCode(42)).toBeNull();
  });

  it("cria o código na primeira vez e depois devolve sempre o mesmo", async () => {
    const created = fakeDb(() => ({ data: null }));
    const code = await getOrCreateReferralCode("u1", created as never);
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    expect(created.calls.find((c) => c.op === "insert")?.payload).toEqual({ user_id: "u1", code });
    const existing = fakeDb(() => ({ data: { code: "ABCDEF23" } }));
    expect(await getOrCreateReferralCode("u1", existing as never)).toBe("ABCDEF23");
    expect(existing.calls.some((c) => c.op === "insert")).toBe(false);
  });

  it("a ligação guarda o convite e segue para o quiz no idioma certo", () => {
    const res = inviteRoute(new NextRequest("https://nutriphase.exemplo/api/convite?c=abcdef23&locale=pt-BR"));
    expect(res.headers.get("location")).toBe("https://nutriphase.exemplo/pt-BR/quiz");
    expect(res.cookies.get(REFERRAL_COOKIE)?.value).toBe("ABCDEF23");
    const bad = inviteRoute(new NextRequest("https://nutriphase.exemplo/api/convite?c=x"));
    expect(bad.headers.get("location")).toBe("https://nutriphase.exemplo/quiz");
    expect(bad.cookies.get(REFERRAL_COOKIE)).toBeUndefined();
  });
});

describe("amiga que entra", () => {
  const db = () => fakeDb((call: DbCall) => (call.table === "referral_codes" ? { data: { user_id: "ana" } } : undefined));

  it("liga a amiga a quem a convidou", async () => {
    const d = db();
    expect(await recordReferralJoin({ code: "ABCDEF23", referredId: "rita", checkoutSessionId: "cs_1", alreadyCustomer: false }, d as never)).toBe(true);
    expect(d.calls.find((c) => c.table === "referrals")?.payload).toEqual({
      referrer_id: "ana",
      code: "ABCDEF23",
      referred_id: "rita",
      status: "joined",
      stripe_checkout_session_id: "cs_1",
    });
  });

  it("nunca a própria pessoa, nem quem já era cliente, nem códigos inválidos", async () => {
    const d = db();
    expect(await recordReferralJoin({ code: "ABCDEF23", referredId: "ana", checkoutSessionId: "cs_1", alreadyCustomer: false }, d as never)).toBe(false);
    expect(await recordReferralJoin({ code: "ABCDEF23", referredId: "rita", checkoutSessionId: "cs_1", alreadyCustomer: true }, d as never)).toBe(false);
    expect(await recordReferralJoin({ code: "??", referredId: "rita", checkoutSessionId: "cs_1", alreadyCustomer: false }, d as never)).toBe(false);
    expect(d.calls.some((c) => c.table === "referrals")).toBe(false);
  });
});

describe("recompensa de quem convidou", () => {
  function setup(opts: { status?: string; rewarded?: number; sub?: unknown; claim?: boolean } = {}) {
    const db = fakeDb((call: DbCall) => {
      if (call.table === "referrals" && call.op === "select" && call.filters.some((f) => f[1] === "referred_id")) return { data: { id: 7, referrer_id: "ana", status: opts.status ?? "joined" } };
      if (call.table === "referrals" && call.op === "select") return { count: opts.rewarded ?? 0 };
      if (call.table === "referrals" && call.op === "update" && (call.payload as { status?: string }).status === "rewarded") return { data: opts.claim === false ? null : { id: 7 } };
      if (call.table === "subscriptions") return { data: opts.sub === undefined ? { stripe_customer_id: "cus_ana", stripe_subscription_id: "sub_ana", status: "active" } : opts.sub };
      if (call.table === "profiles") return { data: { locale: "pt-PT" } };
      return undefined;
    });
    const stripe = {
      subscriptions: { retrieve: vi.fn().mockResolvedValue({ currency: "eur" }) },
      customers: { createBalanceTransaction: vi.fn().mockResolvedValue({}) },
    };
    return { db, stripe };
  }

  it("crédito de 1 mês ao preço mensal, uma única vez", async () => {
    const { db, stripe } = setup();
    expect(await rewardReferrer("rita", stripe as never, db as never)).toBe("rewarded");
    expect(stripe.customers.createBalanceTransaction).toHaveBeenCalledWith(
      "cus_ana",
      expect.objectContaining({ amount: -999, currency: "eur" }),
      { idempotencyKey: "referral-reward-7" },
    );
    const done = db.calls.filter((c) => c.table === "referrals" && c.op === "update").map((c) => c.payload);
    expect(done).toEqual([expect.objectContaining({ status: "rewarded" }), { reward_cents: 999, reward_currency: "EUR" }]);
  });

  it("sem recompensa: já recompensada, acima do limite, sem subscrição, ou outro pedido chegou primeiro", async () => {
    for (const opts of [{ status: "rewarded" }, { rewarded: 12 }, { sub: null }, { claim: false }]) {
      const { db, stripe } = setup(opts);
      expect(await rewardReferrer("rita", stripe as never, db as never)).not.toBe("rewarded");
      expect(stripe.customers.createBalanceTransaction).not.toHaveBeenCalled();
    }
  });

  it("se o Stripe falhar, desfaz a reserva para voltar a tentar", async () => {
    const { db, stripe } = setup();
    stripe.customers.createBalanceTransaction.mockRejectedValue(new Error("stripe em baixo"));
    await expect(rewardReferrer("rita", stripe as never, db as never)).rejects.toThrow();
    const last = db.calls.filter((c) => c.table === "referrals" && c.op === "update").at(-1);
    expect(last?.payload).toEqual({ status: "joined", rewarded_at: null });
  });
});

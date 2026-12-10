import { describe, expect, it } from "vitest";
import { grantsAccess } from "@/lib/billing/access";
import { emailHasAccess } from "@/server/billing/access";
import { fakeDb } from "./helpers/fake-db";

const now = new Date("2026-12-10T12:00:00Z");

describe("acesso à app depois do pagamento", () => {
  it("só subscrições ativas ou em período grátis, dentro do prazo, dão acesso", () => {
    expect(grantsAccess({ status: "trialing", current_period_end: "2026-12-17T00:00:00Z" }, now)).toBe(true);
    expect(grantsAccess({ status: "active", current_period_end: null }, now)).toBe(true);
    expect(grantsAccess({ status: "active", current_period_end: "2026-12-01T00:00:00Z" }, now)).toBe(false);
    for (const status of ["canceled", "past_due", "unpaid", "incomplete"]) {
      expect(grantsAccess({ status, current_period_end: "2027-01-01T00:00:00Z" }, now)).toBe(false);
    }
  });

  it("deteta quem já é cliente pelo email, para não cobrar duas vezes", async () => {
    const db = fakeDb(() => ({ data: [{ status: "active", current_period_end: "2027-01-01T00:00:00Z" }] }));
    const rpcCalls: unknown[] = [];
    (db as unknown as { rpc: unknown }).rpc = async (_: string, args: unknown) => (rpcCalls.push(args), { data: "u-1", error: null });
    expect(await emailHasAccess(db as never, "Ana@Exemplo.PT", now)).toBe(true);
    expect(rpcCalls).toEqual([{ p_email: "ana@exemplo.pt" }]);
    expect(db.calls[0].filters).toContainEqual(["eq", "user_id", "u-1"]);
  });

  it("email sem conta, ou com a subscrição cancelada, pode comprar", async () => {
    const none = fakeDb();
    (none as unknown as { rpc: unknown }).rpc = async () => ({ data: null, error: null });
    expect(await emailHasAccess(none as never, "nova@exemplo.pt", now)).toBe(false);
    const canceled = fakeDb(() => ({ data: [{ status: "canceled", current_period_end: "2027-01-01T00:00:00Z" }] }));
    (canceled as unknown as { rpc: unknown }).rpc = async () => ({ data: "u-2", error: null });
    expect(await emailHasAccess(canceled as never, "antiga@exemplo.pt", now)).toBe(false);
    expect(await emailHasAccess(canceled as never, null, now)).toBe(false);
  });
});

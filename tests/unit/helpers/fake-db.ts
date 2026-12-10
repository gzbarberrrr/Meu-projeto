/**
 * Cliente Supabase falso para testes: regista cada operação e responde com o que o teste definir.
 */
export interface DbCall {
  table: string;
  op: "select" | "insert" | "update" | "delete" | "upsert";
  payload?: unknown;
  filters: [string, string, unknown][];
}

export type Responder = (call: DbCall) => { data?: unknown; error?: unknown; count?: number } | undefined;

export function fakeDb(responder: Responder = () => undefined) {
  const calls: DbCall[] = [];
  const db = {
    calls,
    from(table: string) {
      const call: DbCall = { table, op: "select", filters: [] };
      let recorded = false;
      const record = () => {
        if (!recorded) {
          calls.push(call);
          recorded = true;
        }
      };
      const result = () => {
        record();
        const r = responder(call) ?? {};
        return { data: r.data ?? null, error: r.error ?? null, count: r.count ?? null };
      };
      const builder: Record<string, unknown> = {};
      const chain = (name: string, fn?: (...a: unknown[]) => void) => {
        builder[name] = (...args: unknown[]) => {
          fn?.(...args);
          return builder;
        };
      };
      chain("select", () => {
        if (call.op === "select") call.op = "select";
      });
      chain("insert", (p) => {
        call.op = "insert";
        call.payload = p;
      });
      chain("upsert", (p) => {
        call.op = "upsert";
        call.payload = p;
      });
      chain("update", (p) => {
        call.op = "update";
        call.payload = p;
      });
      chain("delete", () => {
        call.op = "delete";
      });
      for (const f of ["eq", "neq", "in", "gte", "lte", "lt", "gt", "not", "is"]) chain(f, (col, val) => call.filters.push([f, String(col), val]));
      for (const f of ["order", "limit", "range"]) chain(f);
      builder.maybeSingle = async () => result();
      builder.single = async () => result();
      builder.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(result()).then(resolve, reject);
      return builder;
    },
    rpc: async () => ({ data: 0, error: null }),
    auth: { admin: { getUserById: async (id: string) => ({ data: { user: { id, email: `${id}@exemplo.pt` } }, error: null }) } },
    storage: { from: () => ({ upload: async () => ({ error: null }), remove: async () => ({ error: null }) }) },
  };
  return db;
}

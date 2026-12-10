/** A mesma regra da função has_active_subscription() da base de dados. */
export interface SubscriptionAccessRow {
  status: string;
  current_period_end: string | null;
}

export function grantsAccess(row: SubscriptionAccessRow, now = new Date()) {
  if (row.status !== "active" && row.status !== "trialing") return false;
  return row.current_period_end === null || new Date(row.current_period_end) > now;
}

import { query } from "../db.js";
import { randomUUID } from "crypto";

export interface UsageTotals {
  total_count: number;
  total_cost_paisa: number;
}

export async function ensureUsageTables() {
  await query(
    `
    CREATE TABLE IF NOT EXISTS usage_events (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      resource TEXT NOT NULL,
      request_id TEXT NOT NULL UNIQUE,
      cost_paisa INTEGER NOT NULL,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    `
  );
}

export async function recordUsageEvent(params: {
  userId: string;
  email: string;
  resource: string;
  requestId: string;
  costPaisa: number;
}) {
  await ensureUsageTables();
  const id = randomUUID();
  const { userId, email, resource, requestId, costPaisa } = params;
  await query(
    `
    INSERT INTO usage_events (id, user_id, email, resource, request_id, cost_paisa)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (request_id) DO NOTHING
    `,
    [id, userId, email, resource, requestId, costPaisa]
  );
}

export async function getUsageTotalsForUser(userId: string): Promise<UsageTotals> {
  await ensureUsageTables();
  const res = await query<{ total_count: string; total_cost_paisa: string | null }>(
    `
    SELECT
      COUNT(*)::text as total_count,
      COALESCE(SUM(cost_paisa), 0)::text as total_cost_paisa
    FROM usage_events
    WHERE user_id = $1
    `,
    [userId]
  );
  const row = res.rows[0];
  return {
    total_count: parseInt(row?.total_count || "0", 10) || 0,
    total_cost_paisa: parseInt(row?.total_cost_paisa || "0", 10) || 0,
  };
}

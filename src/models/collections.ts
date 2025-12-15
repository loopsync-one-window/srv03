import { randomUUID } from "crypto";
import { query } from "../db.js";
import { findUserByEmail, getOrCreateUserByEmail, User } from "./user.js";
import { AgentResponse } from "../types/AgentResponse.js";
import { CeresPageSnapshot } from "../types/Snapshot.js";

async function ensureCollectionsTable() {
  await query(
    `
    CREATE TABLE IF NOT EXISTS ceres_collections (
      id VARCHAR(64) PRIMARY KEY,
      user_id VARCHAR(64) NOT NULL,
      session VARCHAR(64) NULL,
      interaction VARCHAR(128) NULL,
      goal TEXT NULL,
      response_json JSONB NULL,
      request_id VARCHAR(128) UNIQUE NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
    `
  );
}

function formatDate(ts: string): { date: string; time: string } {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${mi}` };
}

export async function listCollectionsForEmail(email: string) {
  await ensureCollectionsTable();
  const user = await findUserByEmail(email);
  if (!user) return [];
  const res = await query<{
    id: string;
    created_at: string;
    session: string | null;
    interaction: string | null;
  }>(
    `SELECT id, created_at, session, interaction FROM ceres_collections WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id]
  );
  return res.rows.map((row) => {
    const fmt = formatDate(row.created_at);
    const sid = row.session || `CERES-${row.id.slice(0, 4)}`;
    return {
      id: row.id,
      date: fmt.date,
      time: fmt.time,
      owner: email,
      interaction: row.interaction || "Ceres Assist Interaction",
      session: sid,
      actions: ["agent"],
    };
  });
}

export async function getCollectionDetailById(id: string, email: string) {
  await ensureCollectionsTable();
  const user = await findUserByEmail(email);
  if (!user) return null;
  const res = await query<{
    id: string;
    session: string | null;
    interaction: string | null;
    goal: string | null;
    response_json: any | null;
    created_at: string;
  }>(
    `SELECT id, session, interaction, goal, response_json, created_at FROM ceres_collections WHERE id = $1 AND user_id = $2`,
    [id, user.id]
  );
  const row = res.rows[0] || null;
  if (!row) return null;
  return {
    id: row.id,
    session: row.session || `sess_${row.id.slice(0, 4)}`,
    interaction: row.interaction || "Ceres Assist Interaction",
    goal: row.goal || "",
    responses: row.response_json || {},
  };
}

export async function upsertCollectionRecord(params: {
  email: string;
  goal?: string | null;
  response?: AgentResponse | null;
  page?: CeresPageSnapshot | null;
  session?: string | null;
  interaction?: string | null;
  requestId?: string | null;
}) {
  await ensureCollectionsTable();
  const user: User = await getOrCreateUserByEmail(params.email);
  const requestId = params.requestId || null;
  if (requestId) {
    const existing = await query<{ id: string }>(
      `SELECT id FROM ceres_collections WHERE request_id = $1 AND user_id = $2`,
      [requestId, user.id]
    );
    if (existing.rows[0]) {
      const id = existing.rows[0].id;
      await query(
        `
        UPDATE ceres_collections
        SET
          goal = COALESCE($1, goal),
          response_json = COALESCE($2, response_json),
          session = COALESCE($3, session),
          interaction = COALESCE($4, interaction)
        WHERE id = $5 AND user_id = $6
        `,
        [
          params.goal ?? null,
          params.response ? JSON.stringify(params.response) : null,
          params.session ?? null,
          params.interaction ?? null,
          id,
          user.id,
        ]
      );
      return { id };
    }
  }
  const id = `col_${Math.random().toString(36).slice(2, 6)}${Math.random().toString(36).slice(2, 4)}`;
  await query(
    `
    INSERT INTO ceres_collections
      (id, user_id, session, interaction, goal, response_json, request_id)
    VALUES
      ($1, $2, $3, $4, $5, $6, $7)
    `,
    [
      id,
      user.id,
      params.session ?? null,
      params.interaction ?? null,
      params.goal ?? null,
      params.response ? JSON.stringify(params.response) : null,
      requestId,
    ]
  );
  return { id };
}


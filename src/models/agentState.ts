import { query } from "../db.js";
import { randomUUID } from "crypto";
import { AgentResponse } from "../types/AgentResponse.js";

export interface AgentState {
  id: string;
  user_id: string;
  goal: string | null;
  steps: any[];
  last_response: AgentResponse | null;
  updated_at: string;
}

export async function getAgentStateForUser(userId: string): Promise<AgentState | null> {
  const res = await query<AgentState>(
    "SELECT id, user_id, goal, steps, last_response, updated_at FROM agent_states WHERE user_id = $1",
    [userId]
  );
  return res.rows[0] || null;
}

export async function upsertAgentStateForUser(
  userId: string,
  goal: string | null,
  steps: any[],
  lastResponse: AgentResponse | null
): Promise<AgentState> {
  const existing = await getAgentStateForUser(userId);
  if (existing) {
    await query(
      `
      UPDATE agent_states
         SET goal = $2,
             steps = $3,
             last_response = $4,
             updated_at = now()
       WHERE user_id = $1
      `,
      [userId, goal, JSON.stringify(steps || []), lastResponse ? JSON.stringify(lastResponse) : null]
    );
  } else {
    const id = randomUUID();
    await query(
      `
      INSERT INTO agent_states (id, user_id, goal, steps, last_response)
      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        id,
        userId,
        goal,
        JSON.stringify(steps || []),
        lastResponse ? JSON.stringify(lastResponse) : null,
      ]
    );
  }

  const res = await query<AgentState>(
    "SELECT id, user_id, goal, steps, last_response, updated_at FROM agent_states WHERE user_id = $1",
    [userId]
  );
  return res.rows[0];
}

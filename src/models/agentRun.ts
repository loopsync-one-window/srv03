import { query } from "../db.js";
import { randomUUID } from "crypto";
import { AgentResponse } from "../types/AgentResponse.js";
import { CeresPageSnapshot } from "../types/Snapshot.js";

export async function insertAgentRun(params: {
  userId: string;
  goal: string;
  page: CeresPageSnapshot;
  response: AgentResponse;
}) {
  const id = randomUUID();
  const { userId, goal, page, response } = params;
  await query(
    `
    INSERT INTO agent_runs
      (id, user_id, goal, page_url, page_title, request_snapshot, response_message, response_actions)
    VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8)
    `,
    [
      id,
      userId,
      goal,
      page.url,
      page.title,
      JSON.stringify(page),
      response.message,
      JSON.stringify(response.actions),
    ]
  );
}

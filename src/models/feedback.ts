import { query } from "../db.js";
import { randomUUID } from "crypto";

export interface FeedbackItem {
  id: string;
  user_id: string;
  goal: string;
  response_text: string;
  created_at: string;
}

export async function ensureFeedbackTable() {
  await query(
    `
    CREATE TABLE IF NOT EXISTS feedback (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      goal TEXT NOT NULL,
      response_text TEXT NOT NULL,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    `
  );
}

export async function insertFeedback(params: { userId: string; goal: string; responseText: string }) {
  await ensureFeedbackTable();
  const id = randomUUID();
  const { userId, goal, responseText } = params;
  await query(
    `
    INSERT INTO feedback (id, user_id, goal, response_text)
    VALUES ($1, $2, $3, $4)
    `,
    [id, userId, goal, responseText]
  );
  return { id };
}

export async function getFeedbackForUser(userId: string): Promise<FeedbackItem[]> {
  await ensureFeedbackTable();
  const res = await query<FeedbackItem>(
    `SELECT id, user_id, goal, response_text, created_at FROM feedback WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return res.rows;
}


import { query } from "../db.js";
import { randomUUID } from "crypto";

export interface Thread {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  // deleted_at optional at runtime; not selected in current queries
}

export interface Message {
  id: string;
  thread_id: string;
  role: "user" | "assistant";
  content: string;
  metadata: any | null;
  created_at: string;
}

export async function ensureChatTables() {
  await query(
    `
    CREATE TABLE IF NOT EXISTS threads (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY,
      thread_id UUID NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
      role VARCHAR(16) NOT NULL,
      content TEXT NOT NULL,
      metadata JSONB,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    ALTER TABLE threads ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP(3);
    `
  );
}

export function generateTitleFromText(text: string): string {
  const t = (text || "").trim().replace(/\s+/g, " ");
  if (!t) return "New Thread";
  const max = 60;
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export async function createThread(userId: string, title?: string | null): Promise<Thread> {
  await ensureChatTables();
  const id = randomUUID();
  await query(
    "INSERT INTO threads (id, user_id, title) VALUES ($1, $2, $3)",
    [id, userId, title ?? null]
  );
  const res = await query<Thread>(
    "SELECT id, user_id, title, created_at, updated_at FROM threads WHERE id = $1",
    [id]
  );
  return res.rows[0];
}

export async function updateThreadTitle(threadId: string, userId: string, title: string): Promise<Thread | null> {
  await ensureChatTables();
  await query(
    "UPDATE threads SET title = $3, updated_at = now() WHERE id = $1 AND user_id = $2",
    [threadId, userId, title]
  );
  const res = await query<Thread>(
    "SELECT id, user_id, title, created_at, updated_at FROM threads WHERE id = $1 AND user_id = $2",
    [threadId, userId]
  );
  return res.rows[0] || null;
}

export async function insertMessage(params: { threadId: string; userId: string; role: "user" | "assistant"; content: string; metadata?: any }): Promise<Message | null> {
  const { threadId, userId, role, content, metadata } = params;
  await ensureChatTables();
  const own = await query<{ id: string }>("SELECT id FROM threads WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL", [threadId, userId]);
  if (!own.rows[0]) return null;
  const id = randomUUID();
  await query(
    "INSERT INTO messages (id, thread_id, role, content, metadata) VALUES ($1, $2, $3, $4, $5)",
    [id, threadId, role, content, metadata ? JSON.stringify(metadata) : null]
  );
  await query("UPDATE threads SET updated_at = now() WHERE id = $1", [threadId]);
  const res = await query<Message>(
    "SELECT id, thread_id, role, content, metadata, created_at FROM messages WHERE id = $1",
    [id]
  );
  return res.rows[0] || null;
}

export async function getThreadsForUser(userId: string): Promise<Thread[]> {
  await ensureChatTables();
  const res = await query<Thread>(
    "SELECT id, user_id, title, created_at, updated_at FROM threads WHERE user_id = $1 AND deleted_at IS NULL ORDER BY updated_at DESC",
    [userId]
  );
  return res.rows;
}

export async function getMessagesForThread(threadId: string, userId: string): Promise<Message[]> {
  await ensureChatTables();
  const own = await query<{ id: string }>("SELECT id FROM threads WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL", [threadId, userId]);
  if (!own.rows[0]) return [];
  const res = await query<Message>(
    "SELECT id, thread_id, role, content, metadata, created_at FROM messages WHERE thread_id = $1 ORDER BY created_at ASC",
    [threadId]
  );
  return res.rows;
}

export async function getLatestUserMessage(threadId: string, userId: string): Promise<string | null> {
  await ensureChatTables();
  const own = await query<{ id: string }>("SELECT id FROM threads WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL", [threadId, userId]);
  if (!own.rows[0]) return null;
  const res = await query<{ content: string }>(
    "SELECT content FROM messages WHERE thread_id = $1 AND role = 'user' ORDER BY created_at DESC LIMIT 1",
    [threadId]
  );
  return res.rows[0]?.content || null;
}

export async function softDeleteThread(threadId: string, userId: string): Promise<boolean> {
  await ensureChatTables();
  const res = await query<{ id: string }>(
    "UPDATE threads SET deleted_at = now(), updated_at = now() WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL RETURNING id",
    [threadId, userId]
  );
  return !!res.rows[0];
}

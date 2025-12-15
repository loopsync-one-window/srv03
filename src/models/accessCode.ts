import { query } from "../db.js";
import { randomUUID } from "crypto";

export interface AccessMeta {
  user_id: string;
  change_count: number;
  blocked: boolean;
}

async function ensureTables() {
  await query(
    `
    CREATE TABLE IF NOT EXISTS user_access_ids (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_id VARCHAR(5) NOT NULL UNIQUE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS user_access_meta (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      change_count INTEGER NOT NULL DEFAULT 0,
      blocked BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    `
  );
}

async function generateUniqueAccessCode(): Promise<string> {
  while (true) {
    const n = 10000 + Math.floor(Math.random() * 90000);
    const candidate = String(n);
    const exists = await query<{ access_id: string }>(
      "SELECT access_id FROM user_access_ids WHERE access_id = $1",
      [candidate]
    );
    if (!exists.rows[0]) return candidate;
  }
}

export async function getOrCreateAccessCode(userId: string): Promise<string> {
  await ensureTables();
  const res = await query<{ access_id: string }>(
    "SELECT access_id FROM user_access_ids WHERE user_id = $1",
    [userId]
  );
  const existing = res.rows[0]?.access_id;
  if (existing) {
    await ensureMetaRow(userId);
    return existing;
  }
  const code = await generateUniqueAccessCode();
  await query("INSERT INTO user_access_ids (user_id, access_id) VALUES ($1, $2)", [userId, code]);
  await ensureMetaRow(userId);
  return code;
}

export async function getAccessMeta(userId: string): Promise<AccessMeta> {
  await ensureTables();
  await ensureMetaRow(userId);
  const res = await query<AccessMeta>(
    "SELECT user_id, change_count, blocked FROM user_access_meta WHERE user_id = $1",
    [userId]
  );
  const row = res.rows[0];
  return {
    user_id: userId,
    change_count: row?.change_count || 0,
    blocked: !!row?.blocked,
  };
}

async function ensureMetaRow(userId: string) {
  const res = await query<{ user_id: string }>(
    "SELECT user_id FROM user_access_meta WHERE user_id = $1",
    [userId]
  );
  if (!res.rows[0]) {
    await query(
      "INSERT INTO user_access_meta (user_id, change_count, blocked) VALUES ($1, $2, $3)",
      [userId, 0, false]
    );
  }
}

const BLOCK_LIMIT = 12;
const CHARGE_THRESHOLD = 3;

export async function changeAccessCode(userId: string): Promise<{ code: string; changeCount: number; isChargable: boolean; isBlocked: boolean }> {
  await ensureTables();
  const meta = await getAccessMeta(userId);
  if (meta.blocked) {
    const current = await getOrCreateAccessCode(userId);
    return { code: current, changeCount: meta.change_count, isChargable: false, isBlocked: true };
  }
  const code = await generateUniqueAccessCode();
  await query("UPDATE user_access_ids SET access_id = $2 WHERE user_id = $1", [userId, code]);
  const newCount = meta.change_count + 1;
  const willBlock = newCount > BLOCK_LIMIT;
  await query(
    `
    UPDATE user_access_meta
       SET change_count = $2,
           blocked = $3,
           updated_at = now()
     WHERE user_id = $1
    `,
    [userId, newCount, willBlock]
  );
  const isChargable = newCount >= CHARGE_THRESHOLD;
  return { code, changeCount: newCount, isChargable, isBlocked: willBlock };
}

export async function recoverAccessCode(userId: string): Promise<{ code: string; changeCount: number; isBlocked: boolean }> {
  await ensureTables();
  const code = await generateUniqueAccessCode();
  await query("UPDATE user_access_ids SET access_id = $2 WHERE user_id = $1", [userId, code]);
  await query(
    `
    UPDATE user_access_meta
       SET change_count = $2,
           blocked = $3,
           updated_at = now()
     WHERE user_id = $1
    `,
    [userId, 1, false]
  );
  return { code, changeCount: 1, isBlocked: false };
}

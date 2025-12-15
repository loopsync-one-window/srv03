import { query } from "../db.js";
import { randomUUID } from "crypto";

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  token: string;
  created_at: string;
  expires_at: string | null;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const existing = await query<User>(
    "SELECT id, email, created_at FROM users WHERE email = $1",
    [email]
  );
  return existing.rows[0] || null;
}

export async function createUser(email: string): Promise<User> {
  const id = randomUUID();
  await query(
    "INSERT INTO users (id, email) VALUES ($1, $2)",
    [id, email]
  );
  const created = await query<User>(
    "SELECT id, email, created_at FROM users WHERE id = $1",
    [id]
  );
  return created.rows[0];
}

export async function getOrCreateUserByEmail(email: string): Promise<User> {
  const existing = await findUserByEmail(email);
  if (existing) return existing;
  return createUser(email);
}

export async function createSession(userId: string): Promise<Session> {
  const id = randomUUID();
  const token = randomUUID();
  await query(
    "INSERT INTO sessions (id, user_id, token) VALUES ($1, $2, $3)",
    [id, userId, token]
  );

  const res = await query<Session>(
    "SELECT id, user_id, token, created_at, expires_at FROM sessions WHERE id = $1",
    [id]
  );
  return res.rows[0];
}

export async function findSessionByToken(token: string): Promise<Session | null> {
  const res = await query<Session>(
    "SELECT id, user_id, token, created_at, expires_at FROM sessions WHERE token = $1",
    [token]
  );
  return res.rows[0] || null;
}

export async function findUserById(id: string): Promise<User | null> {
  const res = await query<User>(
    "SELECT id, email, created_at FROM users WHERE id = $1",
    [id]
  );
  return res.rows[0] || null;
}

import { Router } from "express";
import { findUserByEmail, createUser } from "../models/user.js";
import { query } from "../db.js";
import { randomBytes, randomUUID } from "crypto";

export const authRouter = Router();

authRouter.post("/auth/register", async (req, res) => {
  const { email } = req.body || {};
  const channel = (req.query && (req.query as any).channel) || undefined;
  if (!email || typeof email !== "string") {
    return res.status(400).json({ error: "email is required" });
  }
  const normalized = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalized);
  if (existing) {
    return res.status(200).json({ message: "Email already exists" });
  }
  const user = await createUser(normalized);
  await query(
    `
    CREATE TABLE IF NOT EXISTS user_access_ids (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_id VARCHAR(5) NOT NULL UNIQUE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `
  );
  let candidate: string;
  while (true) {
    const n = 10000 + Math.floor(Math.random() * 90000);
    candidate = String(n);
    const exists = await query<{ access_id: string }>(
      "SELECT access_id FROM user_access_ids WHERE access_id = $1",
      [candidate]
    );
    if (!exists.rows[0]) break;
  }
  await query(
    "INSERT INTO user_access_ids (user_id, access_id) VALUES ($1, $2)",
    [user.id, candidate]
  );
  return res.status(200).json({ message: "Registered successfully", access_id: candidate });
});

authRouter.post("/auth/login", async (req, res) => {
  const { access_id } = req.body || {};
  if (!access_id || typeof access_id !== "string" || !/^\d{5}$/.test(access_id)) {
    return res.status(400).json({ error: "access_id must be 5 digits" });
  }
  await query(
    `
    CREATE TABLE IF NOT EXISTS user_access_ids (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      access_id VARCHAR(5) NOT NULL UNIQUE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `
  );
  const userRes = await query<{ user_id: string }>(
    "SELECT user_id FROM user_access_ids WHERE access_id = $1",
    [access_id]
  );
  const row = userRes.rows[0];
  if (!row) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  const emailRes = await query<{ email: string }>(
    "SELECT email FROM users WHERE id = $1",
    [row.user_id]
  );
  const email = emailRes.rows[0]?.email || "";
  const accessToken = randomBytes(32).toString("hex");
  const refreshToken = randomBytes(32).toString("hex");
  const expiresIn = 1800;
  const expiresAtExpr = "now() + interval '30 minutes'";
  await query(
    "INSERT INTO sessions (id, user_id, token, expires_at) VALUES ($1, $2, $3, " + expiresAtExpr + ")",
    [randomUUID(), row.user_id, accessToken]
  );
  await query(
    `
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      token TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      revoked_at TIMESTAMP(3)
    )
  `
  );
  await query(
    "INSERT INTO refresh_tokens (token, user_id) VALUES ($1, $2)",
    [refreshToken, row.user_id]
  );
  return res.status(200).json({ access_id, email, access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn });
});

authRouter.post("/auth/refresh", async (req, res) => {
  const { refresh_token } = req.body || {};
  if (!refresh_token || typeof refresh_token !== "string") {
    return res.status(400).json({ error: "refresh_token is required" });
  }
  await query(
    `
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      token TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      revoked_at TIMESTAMP(3)
    )
  `
  );
  const rt = await query<{ token: string; user_id: string; revoked_at: string | null }>(
    "SELECT token, user_id, revoked_at FROM refresh_tokens WHERE token = $1",
    [refresh_token]
  );
  const row = rt.rows[0];
  if (!row || row.revoked_at) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  const accessToken = randomBytes(32).toString("hex");
  const expiresIn = 1800;
  const expiresAtExpr = "now() + interval '30 minutes'";
  await query(
    "INSERT INTO sessions (id, user_id, token, expires_at) VALUES ($1, $2, $3, " + expiresAtExpr + ")",
    [randomUUID(), row.user_id, accessToken]
  );
  return res.status(200).json({ access_token: accessToken, expires_in: expiresIn });
});

authRouter.post("/auth/logout", async (req, res) => {
  const { refresh_token } = req.body || {};
  if (!refresh_token || typeof refresh_token !== "string") {
    return res.status(400).json({ error: "refresh_token is required" });
  }
  await query(
    `
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      token TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      revoked_at TIMESTAMP(3)
    )
  `
  );
  const rt = await query<{ token: string }>(
    "SELECT token FROM refresh_tokens WHERE token = $1",
    [refresh_token]
  );
  if (!rt.rows[0]) {
    return res.status(200).json({ ok: true });
  }
  await query(
    "UPDATE refresh_tokens SET revoked_at = now() WHERE token = $1",
    [refresh_token]
  );
  return res.status(200).json({ ok: true });
});

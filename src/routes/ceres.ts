import { Router } from "express";
import { ceresAuthMiddleware } from "../middleware/ceresAuth.js";
import { findUserByEmail } from "../models/user.js";
import { getOrCreateAccessCode, getAccessMeta, changeAccessCode, recoverAccessCode } from "../models/accessCode.js";
import { query } from "../db.js";
import { getUsageTotalsForUser } from "../models/usage.js";
import { listCollectionsForEmail, getCollectionDetailById, upsertCollectionRecord } from "../models/collections.js";

export const ceresRouter = Router();

ceresRouter.use(ceresAuthMiddleware);

ceresRouter.get("/v1/user/access-code", async (req, res) => {
  const email = typeof (req.query as any).email === "string" ? String((req.query as any).email).trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ error: "email is required" });
  const user = await findUserByEmail(email);
  if (!user) return res.status(404).json({ error: "user not found" });
  const code = await getOrCreateAccessCode(user.id);
  const meta = await getAccessMeta(user.id);
  return res.json({
    provider: "ceres",
    appName: "Ceres Assist",
    currentAccessCode: code,
    totalChangeCount: String(meta.change_count),
    isChargable: false,
    isBlocked: meta.blocked
  });
});

ceresRouter.post("/v1/user/access-code/update", async (req, res) => {
  const email = typeof req.body?.email === "string" ? String(req.body.email).trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ error: "email is required" });
  const user = await findUserByEmail(email);
  if (!user) return res.status(404).json({ error: "user not found" });
  const result = await changeAccessCode(user.id);
  return res.json({
    provider: "ceres",
    appName: "Ceres Assist",
    currentAccessCode: result.code,
    totalChangeCount: String(result.changeCount),
    isChargable: result.isChargable,
    isBlocked: result.isBlocked
  });
});

ceresRouter.post("/v1/user/access-code/recover", async (req, res) => {
  const email = typeof req.body?.email === "string" ? String(req.body.email).trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ error: "email is required" });
  const user = await findUserByEmail(email);
  if (!user) return res.status(404).json({ error: "user not found" });
  const result = await recoverAccessCode(user.id);
  return res.json({
    provider: "ceres",
    appName: "Ceres Assist",
    currentAccessCode: result.code,
    totalChangeCount: String(result.changeCount),
    isChargable: false,
    isBlocked: result.isBlocked
  });
});

ceresRouter.get("/v1/user/usage/status", async (req, res) => {
  const email = typeof (req.query as any).email === "string" ? String((req.query as any).email).trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ error: "email is required" });
  const user = await findUserByEmail(email);
  if (!user) return res.status(404).json({ error: "user not found" });
  const totals = await getUsageTotalsForUser(user.id);
  const totalConsumedRequests = totals.total_count;
  const totalBurnRate = Math.round((totals.total_cost_paisa / 100) * 100) / 100;
  return res.json({
    email,
    channel: "ceres",
    totalConsumedRequests,
    totalBurnRate
  });
});

ceresRouter.get("/v1/ceres/collections", async (req, res) => {
  const email = typeof (req.query as any).email === "string" ? String((req.query as any).email).trim().toLowerCase() : "";
  if (!email) return res.status(400).json({ error: "email is required" });
  const items = await listCollectionsForEmail(email);
  return res.json({ collections: items });
});

ceresRouter.get("/v1/ceres/collections/:id/:email", async (req, res) => {
  const id = String(req.params.id);
  const email = String(req.params.email).trim().toLowerCase();
  if (!id || !email) return res.status(400).json({ error: "id and email are required" });
  const detail = await getCollectionDetailById(id, email);
  if (!detail) return res.status(404).json({ error: "collection not found" });
  return res.json(detail);
});

ceresRouter.post("/v1/ceres/collections", async (req, res) => {
  const email = typeof req.body?.email === "string" ? String(req.body.email).trim().toLowerCase() : "";
  const goal = typeof req.body?.goal === "string" ? String(req.body.goal) : null;
  const response = req.body?.response || null;
  const session = typeof req.body?.session === "string" ? String(req.body.session) : null;
  const interaction = typeof req.body?.interaction === "string" ? String(req.body.interaction) : null;
  const requestId = typeof req.body?.requestId === "string" ? String(req.body.requestId) : null;
  if (!email) return res.status(400).json({ error: "email is required" });
  try {
    const result = await upsertCollectionRecord({
      email,
      goal,
      response,
      session,
      interaction,
      requestId,
      page: null
    });
    return res.json({ id: result.id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || "internal error" });
  }
});

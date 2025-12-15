import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { getAgentStateForUser, upsertAgentStateForUser } from "../models/agentState.js";

export const stateRouter = Router();

stateRouter.use(authMiddleware);

stateRouter.get("/visionx/state", async (req, res) => {
  const userId = req.user!.id;
  const state = await getAgentStateForUser(userId);
  if (!state) return res.json({ goal: "", steps: [], lastResponse: null });
  return res.json({ goal: state.goal || "", steps: state.steps || [], lastResponse: state.last_response });
});

stateRouter.post("/visionx/state", async (req, res) => {
  const userId = req.user!.id;
  const { goal, steps, lastResponse } = req.body || {};
  const updated = await upsertAgentStateForUser(
    userId,
    typeof goal === "string" ? goal : null,
    Array.isArray(steps) ? steps : [],
    lastResponse ?? null
  );
  return res.json({ goal: updated.goal || "", steps: updated.steps || [], lastResponse: updated.last_response });
});

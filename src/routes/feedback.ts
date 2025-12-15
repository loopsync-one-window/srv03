import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { insertFeedback, getFeedbackForUser } from "../models/feedback.js";

export const feedbackRouter = Router();

feedbackRouter.use(authMiddleware);

feedbackRouter.post("/feedback", async (req, res) => {
  const userId = req.user!.id;
  const { goal, response, responseText } = req.body || {};
  const g = typeof goal === "string" ? goal.trim() : "";
  const r = typeof responseText === "string" ? responseText : (typeof response === "string" ? response : "");
  if (!g || !r) return res.status(400).json({ error: "goal and response are required" });
  const created = await insertFeedback({ userId, goal: g, responseText: r });
  return res.status(201).json({ id: created.id, userId, goal: g, response: r });
});

feedbackRouter.get("/feedback", async (req, res) => {
  const userId = req.user!.id;
  const items = await getFeedbackForUser(userId);
  return res.json({ feedback: items.map(i => ({ id: i.id, userId: i.user_id, goal: i.goal, response: i.response_text, created_at: i.created_at })) });
});

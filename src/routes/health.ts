import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/visionx/health", (_req, res) => {
  res.json({ status: "ok" });
});

import { Request, Response, NextFunction } from "express";
import { findSessionByToken, findUserById } from "../models/user.js";

const SYSTEM_API_KEY = "ceres.access.9048BBDGEB32";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string };
    }
  }
}

export async function ceresAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const sysKey = (req.headers["x-pepron-key"] as string | undefined) || undefined;
  const accessToken = (req.headers["accesstoken"] as string | undefined) || undefined;

  if (sysKey && sysKey === SYSTEM_API_KEY) {
    return next();
  }

  if (accessToken && accessToken.trim()) {
    const session = await findSessionByToken(accessToken.trim());
    if (!session) return res.status(401).json({ error: "Invalid accessToken" });
    const user = await findUserById(session.user_id);
    if (!user) return res.status(401).json({ error: "User not found" });
    req.user = { id: user.id, email: user.email };
    return next();
  }

  return res.status(401).json({ error: "Missing X-Pepron-Key or accessToken" });
}


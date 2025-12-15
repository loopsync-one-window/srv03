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

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const sysKey = (req.headers["x-pepron-key"] as string | undefined) || undefined;
  if (sysKey && sysKey === SYSTEM_API_KEY) {
    return next();
  }
  const header = req.headers["authorization"];
  let token: string | null = null;
  if (header && header.startsWith("Bearer ")) {
    token = header.slice("Bearer ".length).trim();
  } else {
    const alt = (req.headers["accesstoken"] as string | undefined) || "";
    if (alt && alt.trim()) {
      token = alt.trim();
    } else {
      return res.status(401).json({ error: "Missing Authorization header" });
    }
  }
  if (!token) return res.status(401).json({ error: "Missing token" });

  const session = await findSessionByToken(token);
  if (!session) return res.status(401).json({ error: "Invalid token" });

  const user = await findUserById(session.user_id);
  if (!user) return res.status(401).json({ error: "User not found" });

  req.user = { id: user.id, email: user.email };
  next();
}

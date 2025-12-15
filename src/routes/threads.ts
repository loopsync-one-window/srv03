import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { createThread, updateThreadTitle, insertMessage, getThreadsForUser, getMessagesForThread, generateTitleFromText, getLatestUserMessage, softDeleteThread } from "../models/chat.js";

export const threadsRouter = Router();

threadsRouter.use(authMiddleware);

threadsRouter.post("/threads", async (req, res) => {
  const userId = req.user!.id;
  const { initialTitle, initialMessage, metadata } = req.body || {};
  const t = await createThread(userId, typeof initialTitle === "string" ? initialTitle : null);
  if (typeof initialMessage === "string" && initialMessage.trim()) {
    await insertMessage({ threadId: t.id, userId, role: "user", content: initialMessage.trim(), metadata });
    if (!t.title) {
      const auto = generateTitleFromText(initialMessage);
      await updateThreadTitle(t.id, userId, auto);
    }
  }
  return res.status(200).json({ thread: { id: t.id, title: t.title || null, created_at: t.created_at, updated_at: t.updated_at } });
});

threadsRouter.patch("/threads/:id/title", async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id;
  const { title, auto } = req.body || {};
  let final = typeof title === "string" ? title.trim() : "";
  if (auto) {
    const latest = await getLatestUserMessage(id, userId);
    final = generateTitleFromText(latest || "");
  }
  if (!final) return res.status(400).json({ error: "title is required" });
  const t = await updateThreadTitle(id, userId, final);
  if (!t) return res.status(404).json({ error: "thread not found" });
  return res.json({ thread: { id: t.id, title: t.title, created_at: t.created_at, updated_at: t.updated_at } });
});

threadsRouter.post("/threads/:id/messages", async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id;
  const { role, content, metadata } = req.body || {};
  const r = role === "user" || role === "assistant" ? role : null;
  if (!r || typeof content !== "string" || !content.trim()) {
    return res.status(400).json({ error: "role and content are required" });
  }
  const m = await insertMessage({ threadId: id, userId, role: r, content: content.trim(), metadata });
  if (!m) return res.status(404).json({ error: "thread not found" });
  return res.json({ message: { id: m.id, role: m.role, content: m.content, metadata: m.metadata ?? null, created_at: m.created_at } });
});

threadsRouter.get("/threads", async (req, res) => {
  const userId = req.user!.id;
  const list = await getThreadsForUser(userId);
  return res.json({ threads: list.map(t => ({ id: t.id, title: t.title || null, created_at: t.created_at, updated_at: t.updated_at })) });
});

threadsRouter.get("/threads/:id/messages", async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id;
  const msgs = await getMessagesForThread(id, userId);
  return res.json({ messages: msgs.map(m => ({ id: m.id, role: m.role, content: m.content, metadata: m.metadata ?? null, created_at: m.created_at })) });
});

threadsRouter.delete("/threads/:id", async (req, res) => {
  const userId = req.user!.id;
  const id = req.params.id;
  const ok = await softDeleteThread(id, userId);
  if (!ok) return res.status(404).json({ error: "thread not found" });
  return res.json({ ok: true });
});
